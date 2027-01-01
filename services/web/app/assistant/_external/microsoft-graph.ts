import * as oidc from 'openid-client'
import { Client } from '@microsoft/microsoft-graph-client'
import type { GraphRequest } from '@microsoft/microsoft-graph-client'
import { getMicrosoftToken, setMicrosoftToken } from './microsoft-token'
import type { MicrosoftToken } from './microsoft-token'
import { Mutex } from 'async-mutex'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { config } from '@/app/shared/config'
import { describeError } from './microsoft-problems'
import { findIana } from 'windows-iana'
import { logger } from '@/app/shared/logger'
import type { MicrosoftArea, MicrosoftProblem } from './microsoft-problems'
import { transactional } from '@/app/shared/_external/db/access'
import { z } from 'zod'

export interface MicrosoftUserInfo {
  id: string
  userPrincipalName: string
  displayName: string
  mail: string
}

export async function getLoginRedirectUrl(callbackUrl: string): Promise<URL> {
  const parameters: Record<string, string> = {
    prompt: 'consent',
    redirect_uri: callbackUrl,
    scope: 'offline_access Mail.ReadWrite Mail.Send Tasks.ReadWrite User.Read Calendars.ReadWrite',
  }
  const clientConfig = await getClientConfig()
  return oidc.buildAuthorizationUrl(clientConfig, parameters)
}

export async function handleMicrosoftLoginCallback(user: UserSession, currentUrl: URL): Promise<void> {
  const clientConfig = await getClientConfig()
  const tokenSet = await oidc.authorizationCodeGrant(clientConfig, currentUrl)
  const accessToken = tokenSet.access_token
  const refreshToken = tokenSet.refresh_token
  const expiresAt = Number(tokenSet.expires_at) || Math.floor(Date.now() / 1000) + 3000
  if (!accessToken || !refreshToken) throw new Error('Failed to obtain access or refresh token from Microsoft. Please try again.')
  const token = { access_token: accessToken, expires_at: expiresAt, refresh_token: refreshToken }
  await transactional(async db => {
    await setMicrosoftToken(db, user.email, token)
  })
}

export async function getUserInfo(user: UserSession): Promise<MicrosoftUserInfo | undefined> {
  // Without a token the account is simply not connected (yet), which is not an error
  if (!(await getCurrentToken(user))) return undefined
  return await graphApiRequest(user, '/me', async request => userInfoSchema.parse(await request.get()))
}

export async function graphApiRequest<T>(user: UserSession, url: string, request: (c: GraphRequest) => Promise<T>): Promise<T> {
  const token = await getCurrentToken(user)
  if (!token) throw new Error('No Microsoft Graph token available')
  const graphClient = Client.init({
    authProvider: done => {
      done(null, token.access_token)
    },
  })
  logger.silly(`Fetch data from GraphAPI ${url}`)
  const start = Date.now()
  const result = await request(graphClient.api(url))
  logger.silly(`GraphAPI request ${url} completed in ${(Date.now() - start).toString()}ms`)
  return result
}

const tokenMutex = new Mutex()

export async function getCurrentToken(user: UserSession): Promise<MicrosoftToken | undefined> {
  return tokenMutex.runExclusive(async () => {
    const now = Math.floor(Date.now() / 1000)
    return transactional(async db => {
      const token = await transactional(async innerDb => getMicrosoftToken(innerDb, user.email))
      if (!token) return undefined
      if (token.expires_at > now + 60) return token
      const clientConfig = await getClientConfig()
      const tokenSet = await oidc.refreshTokenGrant(clientConfig, token.refresh_token)
      const accessToken = tokenSet.access_token
      const expiresAt = Number(tokenSet.expires_at) || now + 3000
      const refreshToken = tokenSet.refresh_token ?? token.refresh_token
      const newToken = { access_token: accessToken, expires_at: expiresAt, refresh_token: refreshToken }
      await setMicrosoftToken(db, user.email, newToken)
      logger.info(`Microsoft token for user ${user.email} refreshed`)
      return newToken
    })
  })
}

async function getClientConfig(): Promise<oidc.Configuration> {
  clientConfigCache ??= oidc.discovery(new URL(config.MICROSOFT_GRAPH.ISSUER), config.MICROSOFT_GRAPH.APPLICATION_ID, config.MICROSOFT_GRAPH.CLIENT_SECRET)
  return clientConfigCache
}
let clientConfigCache: Promise<oidc.Configuration> | undefined = undefined

// A time with its own offset is exact, whatever zone Microsoft names next to it
export function toInstant(dateTime: string, timeZone: string, onUnknownZone?: (timeZone: string) => void): Temporal.Instant {
  if (WITH_OFFSET.test(dateTime)) return Temporal.Instant.from(dateTime)
  if (UTC_ZONES.has(timeZone)) return Temporal.Instant.from(`${dateTime}Z`)
  const zone = resolveTimeZone(timeZone)
  if (zone) return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(zone).toInstant()
  const instant = Temporal.Instant.from(`${dateTime}Z`)
  logger.warn(`Unknown time zone "${timeZone}" from Microsoft, read as UTC`)
  onUnknownZone?.(timeZone)
  return instant
}

const WITH_OFFSET = /T.*(?:Z|[+-]\d{2}(?::?\d{2})?)(?:\[.*\])?$/i
const UTC_ZONES = new Set(['', 'UTC', 'tzone://Microsoft/Utc'])

export function toPlainDate(dateTime: string): Temporal.PlainDate {
  return Temporal.PlainDate.from(dateTime.slice(0, 10))
}

export function toGraphDateTime(instant: Temporal.Instant): { dateTime: string; timeZone: string } {
  return { dateTime: instant.toString(), timeZone: 'UTC' }
}

// Only the envelope is validated here, the items are read one by one with readItem
export const listResponseSchema = z.object({ value: z.array(z.unknown()) })

export const deltaResponseSchema = listResponseSchema.extend({
  '@odata.deltaLink': z.string().optional(),
  '@odata.nextLink': z.string().optional(),
})

export function isRemovedItem(raw: unknown): boolean {
  return removedItemSchema.safeParse(raw).success
}

export function identifyItem(raw: unknown): { id: string; name: string } {
  const { data } = itemIdentitySchema.safeParse(raw)
  const id = data?.id ?? crypto.randomUUID()
  return { id, name: data?.subject ?? data?.title ?? data?.displayName ?? data?.name ?? id }
}

export function readItem<T, R>(
  raw: unknown,
  area: MicrosoftArea,
  schema: z.ZodType<T>,
  convert: (item: T, onUnknownZone: (timeZone: string) => void) => R,
): { value?: R; problems: MicrosoftProblem[] } {
  const { id: itemId, name } = identifyItem(raw)
  const problems: MicrosoftProblem[] = []
  try {
    const value = convert(schema.parse(raw), timeZone => {
      // Start and end of an event name the same zone, one entry is enough
      if (problems.length === 0)
        problems.push({ area, itemId, kind: 'unknownZone', message: `"${name}" uses the unknown time zone "${timeZone}" and is shown as UTC` })
    })
    return { problems, value }
  } catch (error: unknown) {
    const reason = error instanceof z.ZodError ? error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') : describeError(error)
    logger.warn(`Skipped unreadable Microsoft ${area} item ${itemId}: ${reason}`)
    return { problems: [{ area, itemId, kind: 'unreadable', message: `"${name}" could not be read: ${reason}` }] }
  }
}

const removedItemSchema = z.object({ '@removed': z.object({ reason: z.string() }), id: z.string() })

const itemIdentitySchema = z.object({
  displayName: z.string().optional().catch(undefined),
  id: z.string().optional().catch(undefined),
  name: z.string().optional().catch(undefined),
  subject: z.string().optional().catch(undefined),
  title: z.string().optional().catch(undefined),
})

function resolveTimeZone(timeZone: string): string | undefined {
  try {
    Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(timeZone)
    return timeZone
  } catch {
    return findIana(timeZone)[0]
  }
}

const userInfoSchema = z.object({
  displayName: z.string(),
  id: z.string(),
  mail: z.string(),
  userPrincipalName: z.string(),
}) satisfies z.ZodType<MicrosoftUserInfo>
