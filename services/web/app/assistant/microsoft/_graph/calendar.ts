import {
  deltaResponseSchema,
  graphApiRequest,
  identifyItem,
  isRemovedItem,
  listResponseSchema,
  readItem,
  toGraphDateTime,
  toInstant,
} from '@/app/assistant/_external/microsoft-graph'
import { Mutex } from 'async-mutex'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { logger } from '@/app/shared/logger'
import { syncProblem } from '@/app/assistant/_external/microsoft-problems'
import type { MicrosoftProblem } from '@/app/assistant/_external/microsoft-problems'
import { z } from 'zod'

export interface MicrosoftCalendar {
  id: string
  name: string
  color: string
  hexColor: string
  isDefaultCalendar: boolean
  canEdit: boolean
  canShare: boolean
  canViewPrivateItems: boolean
  owner: { name: string; address: string }
}

export interface MicrosoftCalendarEvent {
  id: string
  subject: string
  bodyPreview: string
  body: { contentType: 'text' | 'html'; content: string }
  start: Temporal.Instant
  end: Temporal.Instant
  location: { displayName: string; uniqueIdType: string }
  isAllDay: boolean
  isCancelled: boolean
  showAs: 'free' | 'tentative' | 'busy' | 'oof' | 'workingElsewhere' | 'unknown'
  importance: 'low' | 'normal' | 'high'
  sensitivity: 'normal' | 'private' | 'personal' | 'confidential'
  createdDateTime: Temporal.Instant
  lastModifiedDateTime: Temporal.Instant
  organizer: { emailAddress: { name: string; address: string } }
  calendarName?: string
}

export interface EventCounts {
  eventsToday: number
  eventsThisWeek: number
}

export interface MicrosoftCalendarWorker {
  getCalendars: () => MicrosoftCalendar[]
  getAllEvents: (startDateTime?: Temporal.Instant, endDateTime?: Temporal.Instant) => MicrosoftCalendarEvent[]
  getEventCount: () => EventCounts
  getStatus: () => string
  getProblems: () => MicrosoftProblem[]
  createEvent: (
    user: UserSession,
    calendarId: string,
    subject: string,
    start: Temporal.Instant,
    end: Temporal.Instant,
    body?: string,
    location?: string,
  ) => Promise<MicrosoftCalendarEvent>
  touch: () => void
}

export interface SerializedCalendarEvent {
  id: string
  subject: string
  bodyPreview: string
  body: { contentType: 'text' | 'html'; content: string }
  start: string
  end: string
  location: { displayName: string; uniqueIdType: string }
  isAllDay: boolean
  isCancelled: boolean
  showAs: 'free' | 'tentative' | 'busy' | 'oof' | 'workingElsewhere' | 'unknown'
  importance: 'low' | 'normal' | 'high'
  sensitivity: 'normal' | 'private' | 'personal' | 'confidential'
  createdDateTime: string
  lastModifiedDateTime: string
  organizer: { emailAddress: { name: string; address: string } }
  calendarName?: string
}

export async function getMicrosoftCalendarWorker(user: UserSession): Promise<MicrosoftCalendarWorker> {
  return facadeMutex.runExclusive(() => {
    const existing = globalThis.calendarWorkers?.get(user.email)
    if (existing) {
      existing.touch()
      return existing
    }
    const worker = createMicrosoftCalendarWorker(user)
    globalThis.calendarWorkers?.set(user.email, worker)
    return worker
  })
}

declare global {
  var calendarWorkers: Map<string, MicrosoftCalendarWorker> | undefined
}
globalThis.calendarWorkers ??= new Map<string, MicrosoftCalendarWorker>()

const facadeMutex = new Mutex()
const inactivityTimeoutMs = 5 * 60 * 1000
const deltaPollIntervalMs = 15 * 1000
const eventWindowMonths = 2

function createMicrosoftCalendarWorker(user: UserSession): MicrosoftCalendarWorker {
  const userId = user.email
  let problems: MicrosoftProblem[] = []
  let calendars: MicrosoftCalendar[] = []
  const events = new Map<string, MicrosoftCalendarEvent>()
  let deltaLink: string | undefined
  let interval: NodeJS.Timeout | undefined
  let timeout: NodeJS.Timeout | undefined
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
    globalThis.calendarWorkers?.delete(userId)
    logger.info(`[MicrosoftCalendarWorker] Worker stopped for user ${userId}`)
  }

  function touch(): void {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(close, inactivityTimeoutMs)
  }

  function getCalendars(): MicrosoftCalendar[] {
    return calendars
  }

  function getStatus(): string {
    return status
  }

  function getProblems(): MicrosoftProblem[] {
    return problems
  }

  function getAllEvents(startDateTime?: Temporal.Instant, endDateTime?: Temporal.Instant): MicrosoftCalendarEvent[] {
    const now = Temporal.Now.instant()
    const windowEnd = now.toZonedDateTimeISO('UTC').add({ months: eventWindowMonths }).toInstant()
    const start = startDateTime ?? now
    const end = endDateTime ?? windowEnd

    if (Temporal.Instant.compare(end, windowEnd) > 0)
      throw new Error(`Cannot retrieve events beyond the next ${eventWindowMonths.toString()} months. Only events within this window are kept in memory.`)

    return Array.from(events.values())
      .filter(e => Temporal.Instant.compare(e.end, start) > 0 && Temporal.Instant.compare(e.start, end) < 0)
      .sort((a, b) => Temporal.Instant.compare(a.start, b.start))
  }

  function getEventCount(): EventCounts {
    const now = Temporal.Now.instant()
    const todayStart = now.toZonedDateTimeISO('UTC').with({ hour: 0, millisecond: 0, minute: 0, second: 0 }).toInstant()
    const todayEnd = todayStart.add({ hours: 24 })
    const weekEnd = todayStart.add({ hours: 7 * 24 })

    let eventsToday = 0
    let eventsThisWeek = 0
    for (const event of events.values()) {
      if (event.isCancelled) continue
      if (Temporal.Instant.compare(event.start, todayStart) >= 0 && Temporal.Instant.compare(event.start, todayEnd) < 0) eventsToday += 1
      else if (Temporal.Instant.compare(event.start, todayEnd) >= 0 && Temporal.Instant.compare(event.start, weekEnd) < 0) eventsThisWeek += 1
    }
    return { eventsThisWeek, eventsToday }
  }

  async function createEvent(
    createUser: UserSession,
    calendarId: string,
    subject: string,
    start: Temporal.Instant,
    end: Temporal.Instant,
    body?: string,
    location?: string,
  ): Promise<MicrosoftCalendarEvent> {
    try {
      const eventBody: Record<string, unknown> = {
        end: toGraphDateTime(end),
        start: toGraphDateTime(start),
        subject,
      }
      if (body) eventBody.body = { content: body, contentType: 'text' }
      if (location) eventBody.location = { displayName: location }
      const response = await graphApiRequest(createUser, `/me/calendars/${calendarId}/events`, async request =>
        rawCalendarEventSchema.parse(await request.header('Prefer', PREFER_UTC).post(eventBody)),
      )
      const event = convertCalendarEvent(response)
      const windowEnd = Temporal.Now.instant().toZonedDateTimeISO('UTC').add({ months: eventWindowMonths }).toInstant()
      if (Temporal.Instant.compare(event.start, windowEnd) <= 0) events.set(event.id, event)

      return event
    } catch (error: unknown) {
      logger.warn(`Failed to create calendar event "${subject}"`, error)
      throw error
    }
  }

  async function doInitialFetch(): Promise<void> {
    const response = await graphApiRequest(user, '/me/calendars', async request => listResponseSchema.parse(await request.get()))
    problems = problems.filter(p => p.kind === 'sync')
    calendars = response.value.map(item => read(item, calendarSchema, calendar => calendar)).filter(calendar => calendar !== undefined)
    events.clear()
    deltaLink = undefined

    const now = Temporal.Now.instant()
    const windowEnd = now.toZonedDateTimeISO('UTC').add({ months: eventWindowMonths }).toInstant()

    await syncCalendarEvents('/me/calendarView/delta', {
      endDateTime: windowEnd.toString(),
      startDateTime: now.toString(),
    })

    const calendarCount = calendars.length
    const eventCount = events.size
    logger.debug(`[MicrosoftCalendarWorker] Initial fetch complete for user ${userId}: ${String(calendarCount)} calendars, ${String(eventCount)} events`)
  }

  async function doDeltaPoll(): Promise<void> {
    if (!deltaLink) throw new Error('Delta link is not set. Initial fetch must be completed before delta polling can occur.')
    await syncCalendarEvents(deltaLink, undefined, true)
    logger.debug(`[MicrosoftCalendarWorker] Delta poll complete for user ${userId}: ${String(events.size)} events`)
  }

  async function syncCalendarEvents(url: string, queryParams?: Record<string, string>, isUpdate = false): Promise<void> {
    let currentUrl: string | undefined = url
    let queryOnFirstCall = queryParams

    while (currentUrl) {
      const deltaResult: z.infer<typeof deltaResponseSchema> = await graphApiRequest(user, currentUrl, async request => {
        if (queryOnFirstCall) {
          const params = queryOnFirstCall
          queryOnFirstCall = undefined
          return deltaResponseSchema.parse(
            await request
              .header('Prefer', PREFER_UTC)
              .query(params)
              .select(
                'id,subject,bodyPreview,body,start,end,location,isAllDay,isCancelled,showAs,importance,sensitivity,createdDateTime,lastModifiedDateTime,organizer',
              )
              .get(),
          )
        }
        return deltaResponseSchema.parse(await request.header('Prefer', PREFER_UTC).get())
      })

      for (const item of deltaResult.value) applyEventChange(item, isUpdate)

      if (deltaResult['@odata.nextLink']) {
        currentUrl = deltaResult['@odata.nextLink']
      } else {
        if (deltaResult['@odata.deltaLink']) deltaLink = deltaResult['@odata.deltaLink']

        currentUrl = undefined
      }
    }
  }

  function applyEventChange(item: unknown, isUpdate: boolean): void {
    const { id } = identifyItem(item)
    if (isRemovedItem(item)) {
      events.delete(id)
      problems = problems.filter(p => p.itemId !== id)
      return
    }
    const event = read(item, rawCalendarEventSchema, convertCalendarEvent)
    if (!event) {
      // An update may carry only the changed properties, so a full fetch decides whether the event is really unreadable
      if (isUpdate && events.has(id)) throw new Error('A changed event could not be read')
      events.delete(id)
      return
    }
    const windowEnd = Temporal.Now.instant().toZonedDateTimeISO('UTC').add({ months: eventWindowMonths }).toInstant()
    if (Temporal.Instant.compare(event.start, windowEnd) <= 0) events.set(event.id, event)
  }

  function read<T, R>(item: unknown, schema: z.ZodType<T>, convert: (raw: T, onUnknownZone: (timeZone: string) => void) => R): R | undefined {
    const { id } = identifyItem(item)
    const result = readItem(item, 'calendar', schema, convert)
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
      problems = [syncProblem('calendar', error), ...problems.filter(p => p.kind !== 'sync')]
      logger.warn(`[MicrosoftCalendarWorker] Initial fetch failed for user ${userId}`, error)
    })
  interval = setInterval(() => {
    doDeltaPoll().catch((error: unknown) => {
      logger.warn(`[MicrosoftCalendarWorker] Poll crash for user ${userId}`, error)
      status = 'connecting'
      doInitialFetch()
        .then(() => {
          status = 'connected'
          problems = problems.filter(p => p.kind !== 'sync')
        })
        .catch((refetchError: unknown) => {
          status = 'error'
          problems = [syncProblem('calendar', refetchError), ...problems.filter(p => p.kind !== 'sync')]
          logger.warn(`[MicrosoftCalendarWorker] Re-fetch after poll crash failed for user ${userId}`, refetchError)
        })
    })
  }, deltaPollIntervalMs)
  timeout = setTimeout(close, inactivityTimeoutMs)

  return { createEvent, getAllEvents, getCalendars, getEventCount, getProblems, getStatus, touch }
}

const dateTimeTimeZoneSchema = z.object({ dateTime: z.string(), timeZone: z.string() })

const rawCalendarEventSchema = z.object({
  body: z.object({ content: z.string(), contentType: z.enum(['text', 'html']) }).optional(),
  bodyPreview: z.string().optional(),
  calendarName: z.string().optional(),
  createdDateTime: z.string().optional(),
  end: dateTimeTimeZoneSchema,
  id: z.string(),
  importance: z.enum(['low', 'normal', 'high']).optional(),
  isAllDay: z.boolean().optional(),
  isCancelled: z.boolean().optional(),
  lastModifiedDateTime: z.string().optional(),
  location: z.object({ displayName: z.string(), uniqueIdType: z.string() }).optional(),
  organizer: z.object({ emailAddress: z.object({ address: z.string(), name: z.string() }) }).optional(),
  sensitivity: z.enum(['normal', 'private', 'personal', 'confidential']).optional(),
  showAs: z.enum(['free', 'tentative', 'busy', 'oof', 'workingElsewhere', 'unknown']).optional(),
  start: dateTimeTimeZoneSchema,
  subject: z.string().optional(),
})

export const calendarSchema = z.object({
  canEdit: z.boolean(),
  canShare: z.boolean(),
  canViewPrivateItems: z.boolean(),
  color: z.string(),
  hexColor: z.string(),
  id: z.string(),
  isDefaultCalendar: z.boolean(),
  name: z.string(),
  owner: z
    .object({ address: z.string(), name: z.string() })
    .nullable()
    .transform(owner => owner ?? { address: '', name: '' }),
}) satisfies z.ZodType<MicrosoftCalendar>

const PREFER_UTC = 'outlook.timezone="UTC"'

type RawCalendarEvent = z.infer<typeof rawCalendarEventSchema>

function convertCalendarEvent(raw: RawCalendarEvent, onUnknownZone?: (timeZone: string) => void): MicrosoftCalendarEvent {
  return {
    body: raw.body ?? { content: '', contentType: 'text' },
    bodyPreview: raw.bodyPreview ?? '',
    calendarName: raw.calendarName,
    createdDateTime: raw.createdDateTime ? toInstant(raw.createdDateTime, '') : Temporal.Now.instant(),
    end: toInstant(raw.end.dateTime, raw.end.timeZone, onUnknownZone),
    id: raw.id,
    importance: raw.importance ?? 'normal',
    isAllDay: raw.isAllDay ?? false,
    isCancelled: raw.isCancelled ?? false,
    lastModifiedDateTime: raw.lastModifiedDateTime ? toInstant(raw.lastModifiedDateTime, '') : Temporal.Now.instant(),
    location: raw.location ?? { displayName: '', uniqueIdType: '' },
    organizer: raw.organizer ?? { emailAddress: { address: '', name: '' } },
    sensitivity: raw.sensitivity ?? 'normal',
    showAs: raw.showAs ?? 'free',
    start: toInstant(raw.start.dateTime, raw.start.timeZone, onUnknownZone),
    subject: raw.subject ?? '',
  }
}
