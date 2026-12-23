import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getDb } from './db'
import { findParticipant, getAccount, getGroup } from './store'
import type { Account, Group } from './store'
import { getConfig } from './config'

/** The administrator flag comes from the group `wichteln-admin` at sign-in; every session belongs to an account. */
export interface Session {
  role: 'admin' | 'user'
  accountId: string
}

const COOKIE = 'wichtel_session'
const MAX_AGE = 60 * 60 * 24 * 60
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function setSession(session: Session) {
  const stored = await ironSession()
  stored.accountId = session.accountId
  stored.role = session.role
  await stored.save()
}

export async function clearSession() {
  ;(await ironSession()).destroy()
}

export async function getSession(): Promise<Session | null> {
  const { accountId, role } = await ironSession()
  return parseSession({ accountId, role })
}

export async function requireAdmin() {
  const s = await getSession()
  if (s?.role !== 'admin') redirect('/')
}

/** Returns the signed-in account, or redirects to the start page. */
export async function requireAccount() {
  const s = await getSession()
  if (!s) redirect('/')
  const account = await getAccount(await getDb(), s.accountId)
  if (!account) redirect('/')
  return account
}

/** Returns the signed-in account's participation in the group, or redirects to the start page. */
export async function requireParticipant(groupId: string) {
  const account = await requireAccount()
  if (!UUID.test(groupId)) redirect('/')
  const found = await findParticipant(await getDb(), groupId, account.id)
  if (!found) redirect('/')
  return { account, ...found }
}

/**
 * Returns the group and the caller's role for managing it: the administrator
 * may manage every group, an account only the groups it owns. Anyone else is
 * sent to the start page.
 */
export async function requireGroupManager(groupId: string): Promise<{ role: 'admin' | 'owner'; group: Group; account: Account | null }> {
  const s = await getSession()
  if (!s) redirect('/')
  const account = s.role === 'user' ? await requireAccount() : null
  if (!UUID.test(groupId)) redirect('/')

  const group = await getGroup(await getDb(), groupId)
  if (!group) redirect('/')
  if (s.role === 'admin') return { account: null, group, role: 'admin' }
  if (!account || group.ownerAccountId !== account.id) redirect('/')
  return { account, group, role: 'owner' }
}

/** Accepts only the current cookie shapes; older participant cookies count as signed out. */
function parseSession(value: unknown): Session | null {
  if (typeof value !== 'object' || value === null) return null
  const candidate = value as { role?: unknown; accountId?: unknown }
  if (typeof candidate.accountId !== 'string') return null
  if (candidate.role === 'admin' || candidate.role === 'user') return { accountId: candidate.accountId, role: candidate.role }
  return null
}

async function ironSession() {
  return getIronSession<Partial<Session>>(await cookies(), {
    cookieName: COOKIE,
    cookieOptions: { httpOnly: true, path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    password: getConfig().sessionSecret,
    ttl: MAX_AGE,
  })
}
