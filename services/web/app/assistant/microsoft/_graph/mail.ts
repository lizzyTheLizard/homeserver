import { deltaResponseSchema, graphApiRequest, identifyItem, isRemovedItem, readItem, toInstant } from '@/app/assistant/_external/microsoft-graph'
import { Mutex } from 'async-mutex'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { logger } from '@/app/shared/logger'
import { syncProblem } from '@/app/assistant/_external/microsoft-problems'
import type { MicrosoftProblem } from '@/app/assistant/_external/microsoft-problems'
import { z } from 'zod'

export type InferenceClassification = 'focused' | 'other'

export interface MicrosoftMessageListItem {
  id: string
  subject: string
  from: { emailAddress: { address: string; name?: string } }
  toRecipients: { emailAddress: { address: string; name?: string } }[]
  receivedDateTime: Temporal.Instant
  isRead: boolean
  bodyPreview: string
  inferenceClassification?: InferenceClassification
}

export interface MicrosoftMessageFull extends MicrosoftMessageListItem {
  body: { contentType: string; content: string }
}

export interface InboxCount {
  focused: number
  focusedUnread: number
  other: number
  otherUnread: number
}

export interface MicrosoftMailWorker {
  getInboxMessages: () => MicrosoftMessageListItem[]
  getMessage: (messageId: string) => Promise<MicrosoftMessageFull | undefined>
  getInboxCount: () => InboxCount
  getStatus: () => string
  getProblems: () => MicrosoftProblem[]
  sendMail: (user: UserSession, to: string[], subject: string, body: string) => Promise<void>
  archiveMessage: (user: UserSession, messageId: string) => Promise<void>
  archiveMessagesFromSender: (user: UserSession, senderEmail: string) => Promise<number>
  touch: () => void
}

export interface SerializedMessageListItem {
  id: string
  subject: string
  from: { emailAddress: { address: string; name?: string } }
  toRecipients: { emailAddress: { address: string; name?: string } }[]
  receivedDateTime: string
  isRead: boolean
  bodyPreview: string
  inferenceClassification?: 'focused' | 'other'
}

export type SerializedMessageFull = SerializedMessageListItem & {
  body: { contentType: string; content: string }
}

export async function getMicrosoftMailWorker(user: UserSession): Promise<MicrosoftMailWorker> {
  return await facadeMutex.runExclusive(() => {
    const existing = globalThis.microsoftMailWorkers?.get(user.email)
    if (existing) {
      existing.touch()
      return existing
    }
    const worker = createMicrosoftMailWorker(user)
    globalThis.microsoftMailWorkers?.set(user.email, worker)
    return worker
  })
}

declare global {
  var microsoftMailWorkers: Map<string, MicrosoftMailWorker> | undefined
}
globalThis.microsoftMailWorkers ??= new Map<string, MicrosoftMailWorker>()

const facadeMutex = new Mutex()
const inactivityTimeoutMs = 5 * 60 * 1000
const deltaPollIntervalMs = 15 * 1000

function createMicrosoftMailWorker(user: UserSession): MicrosoftMailWorker {
  const userId = user.email
  let problems: MicrosoftProblem[] = []
  const messages = new Map<string, MicrosoftMessageListItem>()
  const mutex = new Mutex()
  let deltaLink: string | undefined
  let interval: ReturnType<typeof setInterval> | undefined
  let timeout: ReturnType<typeof setTimeout> | undefined
  let status: 'connecting' | 'connected' | 'error' = 'connecting'

  function close(): void {
    if (interval) {
      clearInterval(interval)
      interval = undefined
    }
    if (timeout) {
      clearTimeout(timeout)
      timeout = undefined
    }
    globalThis.microsoftMailWorkers?.delete(userId)
  }

  function touch(): void {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(close, inactivityTimeoutMs)
  }

  function getInboxMessages(): MicrosoftMessageListItem[] {
    return Array.from(messages.values()).sort((a, b) => Temporal.Instant.compare(b.receivedDateTime, a.receivedDateTime))
  }

  function getStatus(): string {
    return status
  }

  function getProblems(): MicrosoftProblem[] {
    return problems
  }

  async function getMessage(messageId: string): Promise<MicrosoftMessageFull | undefined> {
    return await graphApiRequest(user, `/me/messages/${messageId}`, async request => {
      const response = rawMessageFullSchema.parse(await request.select('id,subject,from,toRecipients,receivedDateTime,isRead,bodyPreview,body').get())
      return convertMessageFull(response)
    })
  }

  function getInboxCount(): InboxCount {
    let focused = 0,
      focusedUnread = 0,
      other = 0,
      otherUnread = 0
    for (const m of messages.values()) {
      if (m.inferenceClassification === 'focused') {
        focused += 1
        if (!m.isRead) focusedUnread += 1
      } else {
        other += 1
        if (!m.isRead) otherUnread += 1
      }
    }
    return { focused, focusedUnread, other, otherUnread }
  }

  async function sendMail(requestUser: UserSession, to: string[], subject: string, body: string): Promise<void> {
    try {
      const toRecipients = to.map(address => ({ emailAddress: { address } }))
      logger.debug(`Send mail to ${to.join(', ')}`)
      await graphApiRequest(requestUser, `/me/sendMail`, async request => {
        await request.post({
          message: { body: { content: body, contentType: 'Text' }, subject, toRecipients },
          saveToSentItems: 'true',
        })
      })
    } catch (error: unknown) {
      logger.warn(`Failed to send Outlook email to ${to.join(', ')}`, error)
      throw error
    }
  }

  async function archiveMessage(requestUser: UserSession, messageId: string): Promise<void> {
    try {
      const message = messages.get(messageId)
      if (!message) throw new Error(`Message with ID ${messageId} not found in cache`)
      messages.delete(messageId)
      const archiveFolder = await getArchiveFolder(requestUser)
      if (!archiveFolder) throw new Error('Archive folder not found. Please check your Outlook setup.')
      logger.debug(`Archive mail ${messageId}`)
      await graphApiRequest(requestUser, `/me/messages/${messageId}/move`, async request => {
        await request.post({ destinationId: archiveFolder })
      })
    } catch (error: unknown) {
      const message = messages.get(messageId)
      logger.warn(
        `Failed to archive Outlook email from ${message?.from.emailAddress.address ?? 'unknown'} with subject "${message?.subject ?? 'unknown'}"`,
        error,
      )
      throw error
    }
  }

  async function archiveMessagesFromSender(requestUser: UserSession, senderEmail: string): Promise<number> {
    return mutex
      .runExclusive(async () => {
        const matching = Array.from(messages.values()).filter(m => m.from.emailAddress.address === senderEmail)
        if (matching.length === 0) return 0
        const archiveFolder = await getArchiveFolder(requestUser)
        if (!archiveFolder) throw new Error('Archive folder not found. Please check your Outlook setup.')
        for (const msg of matching) {
          messages.delete(msg.id)
          logger.debug(`Archive mail ${msg.id}`)
          await graphApiRequest(requestUser, `/me/messages/${msg.id}/move`, async request => {
            await request.post({ destinationId: archiveFolder })
          })
        }
        return matching.length
      })
      .catch((error: unknown) => {
        logger.warn(`Failed to archive Outlook emails from ${senderEmail}`, error)
        throw error
      })
  }

  async function doInitialFetch(): Promise<void> {
    messages.clear()
    problems = problems.filter(p => p.kind === 'sync')
    await syncMessages('/me/mailFolders/inbox/messages/delta')
    logger.debug(`[MicrosoftMailWorker] Initial fetch complete for user ${userId}: ${String(messages.size)} messages`)
  }

  async function doDeltaPoll(): Promise<void> {
    if (!deltaLink) throw new Error('Delta link is not set. Initial fetch must be completed before delta polling can occur.')
    await syncMessages(deltaLink, true)
    logger.debug(`[MicrosoftMailWorker] Delta poll complete for user ${userId}: ${String(messages.size)} messages`)
  }

  async function syncMessages(url: string, isUpdate = false): Promise<void> {
    let currentUrl: string | undefined = url
    while (currentUrl) {
      const deltaResult: z.infer<typeof deltaResponseSchema> = await graphApiRequest(user, currentUrl, async request =>
        deltaResponseSchema.parse(await request.get()),
      )
      for (const item of deltaResult.value) applyMessageChange(item, isUpdate)
      if (deltaResult['@odata.nextLink']) {
        currentUrl = deltaResult['@odata.nextLink']
      } else {
        if (deltaResult['@odata.deltaLink']) deltaLink = deltaResult['@odata.deltaLink']
        currentUrl = undefined
      }
    }
  }

  function applyMessageChange(item: unknown, isUpdate: boolean): void {
    const { id } = identifyItem(item)
    if (isRemovedItem(item)) {
      messages.delete(id)
      problems = problems.filter(p => p.itemId !== id)
      return
    }
    const message = read(item, rawMessageListItemSchema, raw => convertMessageListItem(raw))
    if (message) {
      messages.set(message.id, message)
      return
    }
    // An update may carry only the changed properties, so a full fetch decides whether the message is really unreadable
    if (isUpdate && messages.has(id)) throw new Error('A changed message could not be read')
    messages.delete(id)
  }

  function read<T, R>(item: unknown, schema: z.ZodType<T>, convert: (raw: T, onUnknownZone: (timeZone: string) => void) => R): R | undefined {
    const { id } = identifyItem(item)
    const result = readItem(item, 'mail', schema, convert)
    problems = [...problems.filter(p => p.itemId !== id), ...result.problems]
    return result.value
  }

  status = 'connecting'
  doInitialFetch()
    .then(() => {
      status = 'connected'
      problems = problems.filter(p => p.kind !== 'sync')
    })
    .catch((error: unknown) => {
      status = 'error'
      problems = [syncProblem('mail', error), ...problems.filter(p => p.kind !== 'sync')]
      logger.warn(`[MicrosoftMailWorker] Initial fetch failed for user ${userId}`, error)
    })
  interval = setInterval(() => {
    doDeltaPoll().catch((error: unknown) => {
      logger.warn(`[MicrosoftMailWorker] Poll crash for user ${userId}`, error)
      status = 'connecting'
      doInitialFetch()
        .then(() => {
          status = 'connected'
          problems = problems.filter(p => p.kind !== 'sync')
        })
        .catch((refetchError: unknown) => {
          status = 'error'
          problems = [syncProblem('mail', refetchError), ...problems.filter(p => p.kind !== 'sync')]
          logger.warn(`[MicrosoftMailWorker] Re-fetch after poll crash failed for user ${userId}`, refetchError)
        })
    })
  }, deltaPollIntervalMs)
  timeout = setTimeout(close, inactivityTimeoutMs)

  return {
    archiveMessage,
    archiveMessagesFromSender,
    getInboxCount,
    getInboxMessages,
    getMessage,
    getProblems,
    getStatus,
    sendMail,
    touch,
  }
}

async function getArchiveFolder(user: UserSession): Promise<string | undefined> {
  return await graphApiRequest(user, '/me/mailFolders', async request => {
    const response = archiveFolderSchema.parse(await request.filter("displayName eq 'Archive'").select('id').get())
    return response.value[0]?.id
  })
}

const archiveFolderSchema = z.object({ value: z.array(z.object({ id: z.string() })) })

const emailAddressSchema = z.object({ emailAddress: z.object({ address: z.string(), name: z.string().optional() }) })

const rawMessageListItemSchema = z.object({
  bodyPreview: z.string(),
  from: emailAddressSchema,
  id: z.string(),
  inferenceClassification: z.enum(['focused', 'other']).optional(),
  isRead: z.boolean(),
  receivedDateTime: z.string(),
  subject: z.string(),
  toRecipients: z.array(emailAddressSchema),
})

const rawMessageFullSchema = rawMessageListItemSchema.extend({
  body: z.object({ content: z.string(), contentType: z.string() }),
})

type RawMessageListItem = z.infer<typeof rawMessageListItemSchema>
type RawMessageFull = z.infer<typeof rawMessageFullSchema>

function convertMessageListItem(raw: RawMessageListItem): MicrosoftMessageListItem {
  return {
    bodyPreview: raw.bodyPreview,
    from: raw.from,
    id: raw.id,
    inferenceClassification: raw.inferenceClassification,
    isRead: raw.isRead,
    receivedDateTime: toInstant(raw.receivedDateTime, ''),
    subject: raw.subject,
    toRecipients: raw.toRecipients,
  }
}

function convertMessageFull(raw: RawMessageFull): MicrosoftMessageFull {
  return {
    ...convertMessageListItem(raw),
    body: raw.body,
  }
}
