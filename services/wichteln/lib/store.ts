import { randomUUID } from 'crypto'
import type { Queryable } from './db'
import { selectableWishOwners } from './matching'
import { createInviteToken } from './inviteToken'

export interface Wish {
  title: string
  description: string
}

/** A participant: the membership of an account in one group. `id` is the participant id. */
export interface User {
  id: string
  accountId: string
  name: string
  wish: Wish | null
  /** Id of the user whose wish this user has picked (phase 2) */
  selectedWishOf: string | null
}

export type Phase = 'wishes' | 'selection'

export interface Group {
  id: string
  name: string
  phase: Phase
  inviteToken: string
  createdAt: string
  /** The account that manages the group, or `null` for a group only the administrator manages. */
  ownerAccountId: string | null
  ownerName: string | null
  users: User[]
}

export interface UserRecord {
  group: Group
  user: User
}

export interface Account {
  id: string
  name: string
  email: string | null
  /** An account from before the identity provider: it has no subject and nobody can sign in to it. */
  legacy: boolean
}

/** What the identity provider tells us about a user. */
export interface Profile {
  subject: string
  name: string
  email: string
}

/** An account as the administrator sees it: its name, e-mail address and the names of its groups. */
export interface AccountSummary {
  id: string
  name: string
  email: string | null
  legacy: boolean
  groups: string[]
}

export interface GroupSummary {
  id: string
  name: string
}

export interface StoreSuccess<T> {
  ok: true
  value: T
}

export interface StoreFailure {
  ok: false
  error: string
}

export type StoreResult<T = undefined> = StoreSuccess<T> | StoreFailure

interface GroupRow {
  id: string
  name: string
  phase: Phase
  invite_token: string
  created_at: Date | string
  owner_account_id: string | null
  owner_name: string | null
}

interface UserRow {
  id: string
  group_id: string
  account_id: string
  name: string
  wish_title: string | null
  wish_description: string | null
  selected_wish_of: string | null
}

const GROUP_COLUMNS = 'g.id, g.name, g.phase, g.invite_token, g.created_at, g.owner_account_id, o.name AS owner_name'
const GROUP_FROM = 'wichteln_groups g LEFT JOIN wichteln_accounts o ON o.id = g.owner_account_id'
const USER_COLUMNS = 'p.id, p.group_id, p.account_id, a.name, p.wish_title, p.wish_description, p.selected_wish_of'
const USER_FROM = 'wichteln_participants p JOIN wichteln_accounts a ON a.id = p.account_id'
const USER_ORDER = 'p.created_at, a.name'
const JOIN_CLOSED = 'Die Auswahlphase läuft bereits. Ein Beitritt ist nicht mehr möglich.'

export async function listGroups(db: Queryable): Promise<Group[]> {
  const groups = await db.query<GroupRow>(`SELECT ${GROUP_COLUMNS} FROM ${GROUP_FROM} ORDER BY g.created_at DESC`)
  const users = await db.query<UserRow>(`SELECT ${USER_COLUMNS} FROM ${USER_FROM} ORDER BY ${USER_ORDER}`)
  const usersByGroup = new Map<string, UserRow[]>()

  for (const user of users) {
    const list = usersByGroup.get(user.group_id)
    if (list) list.push(user)
    else usersByGroup.set(user.group_id, [user])
  }

  return groups.map(group => mapGroup(group, usersByGroup.get(group.id) ?? []))
}

export async function getGroup(db: Queryable, groupId: string): Promise<Group | null> {
  const groups = await db.query<GroupRow>(`SELECT ${GROUP_COLUMNS} FROM ${GROUP_FROM} WHERE g.id = $1`, [groupId])
  const group = groups.at(0)
  return group ? loadGroup(db, group) : null
}

export async function getGroupByInviteToken(db: Queryable, token: string): Promise<Group | null> {
  if (!token) return null
  const groups = await db.query<GroupRow>(`SELECT ${GROUP_COLUMNS} FROM ${GROUP_FROM} WHERE g.invite_token = $1`, [token])
  const group = groups.at(0)
  return group ? loadGroup(db, group) : null
}

export async function getAccount(db: Queryable, accountId: string): Promise<Account | null> {
  const rows = await db.query<AccountRow>('SELECT id, name, email, legacy FROM wichteln_accounts WHERE id = $1', [accountId])
  const row = rows.at(0)
  return row ? { email: row.email, id: row.id, legacy: row.legacy, name: row.name } : null
}

/** The account's participation in a group, or `null` if it is not a member. */
export async function findParticipant(db: Queryable, groupId: string, accountId: string): Promise<UserRecord | null> {
  const group = await getGroup(db, groupId)
  if (!group) return null

  const user = group.users.find(candidate => candidate.accountId === accountId)
  return user ? { group, user } : null
}

/** Groups the account is a member of, ordered by name. */
export async function listAccountGroups(db: Queryable, accountId: string): Promise<GroupSummary[]> {
  return db.query<GroupSummary>(
    `SELECT g.id, g.name FROM wichteln_groups g JOIN wichteln_participants p ON p.group_id = g.id
     WHERE p.account_id = $1 ORDER BY lower(g.name), g.created_at`,
    [accountId],
  )
}

/** Groups the account owns, ordered by name. */
export async function listOwnedGroups(db: Queryable, accountId: string): Promise<GroupSummary[]> {
  return db.query<GroupSummary>('SELECT id, name FROM wichteln_groups WHERE owner_account_id = $1 ORDER BY lower(name), created_at', [accountId])
}

/** Makes the account the owner of the group, replacing any owner; `null` clears the owner. */
export async function setGroupOwner(db: Queryable, groupId: string, accountId: string | null): Promise<StoreResult> {
  if (accountId && !(await getAccount(db, accountId))) return { error: 'Konto nicht gefunden.', ok: false }

  const rows = await db.query<{ id: string }>('UPDATE wichteln_groups SET owner_account_id = $1 WHERE id = $2 RETURNING id', [accountId, groupId])
  if (rows.length === 0) return { error: 'Gruppe nicht gefunden.', ok: false }
  return { ok: true, value: undefined }
}

/** Every account with the names of its groups, ordered by name ignoring case. */
export async function listAccounts(db: Queryable): Promise<AccountSummary[]> {
  return db.query<AccountSummary>(
    `SELECT a.id, a.name, a.email, a.legacy, array_remove(array_agg(g.name ORDER BY lower(g.name), g.created_at), NULL) AS groups
     FROM wichteln_accounts a
     LEFT JOIN wichteln_participants p ON p.account_id = a.id
     LEFT JOIN wichteln_groups g ON g.id = p.group_id
     GROUP BY a.id, a.name, a.email, a.legacy
     ORDER BY lower(a.name), a.created_at`,
  )
}

/**
 * Finds the account of an identity provider user by its subject or creates it,
 * and takes over the current username and e-mail address. Never matches an
 * account by name, so nobody inherits a legacy account. If the username is
 * already used by another account, the account keeps (or gets) a name with a
 * suffix of the subject.
 */
export async function upsertAccount(db: Queryable, profile: Profile): Promise<Account> {
  const existing = await db.query<AccountRow>('SELECT id, name, email, legacy FROM wichteln_accounts WHERE subject = $1', [profile.subject])
  const row = existing.at(0)
  if (row) return updateProfile(db, row, profile)

  const id = randomUUID()
  for (const name of [profile.name, suffixed(profile)]) {
    try {
      await db.query('INSERT INTO wichteln_accounts (id, name, email, subject) VALUES ($1, $2, $3, $4)', [id, name, profile.email, profile.subject])
      return { email: profile.email, id, legacy: false, name }
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
      // A concurrent first sign-in of the same user created the account
      const raced = await db.query<AccountRow>('SELECT id, name, email, legacy FROM wichteln_accounts WHERE subject = $1', [profile.subject])
      const winner = raced.at(0)
      if (winner) return { email: winner.email, id: winner.id, legacy: winner.legacy, name: winner.name }
    }
  }
  throw new Error('Could not create the account')
}

/** Creates a group in the wish phase; without `ownerAccountId` only the administrator manages it. */
export async function createGroup(db: Queryable, name: string, ownerAccountId: string | null = null): Promise<StoreResult<Group>> {
  if (!name) return { error: 'Bitte einen Gruppennamen eingeben.', ok: false }

  if (ownerAccountId && !(await getAccount(db, ownerAccountId))) return { error: 'Konto nicht gefunden.', ok: false }

  const groupId = randomUUID()
  await db.query('INSERT INTO wichteln_groups (id, name, phase, invite_token, owner_account_id) VALUES ($1, $2, $3, $4, $5)', [
    groupId,
    name,
    'wishes',
    createInviteToken(name),
    ownerAccountId,
  ])

  const group = await getGroup(db, groupId)
  if (!group) return { error: 'Gruppe konnte nicht erstellt werden.', ok: false }
  return { ok: true, value: group }
}

/** Adds the account to the group during the wish phase; joining twice changes nothing. */
export async function joinGroup(db: Queryable, groupId: string, accountId: string): Promise<StoreResult> {
  const locked = await lockGroup(db, groupId)
  if (!locked) return { error: 'Gruppe nicht gefunden.', ok: false }

  const group = await getGroup(db, groupId)
  if (!group) return { error: 'Gruppe nicht gefunden.', ok: false }
  if (group.users.some(user => user.accountId === accountId)) return { ok: true, value: undefined }
  if (group.phase !== 'wishes') return { error: JOIN_CLOSED, ok: false }

  await db.query('INSERT INTO wichteln_participants (id, group_id, account_id) VALUES ($1, $2, $3) ON CONFLICT (group_id, account_id) DO NOTHING', [
    randomUUID(),
    groupId,
    accountId,
  ])
  return { ok: true, value: undefined }
}

export async function removeParticipant(db: Queryable, groupId: string, userId: string): Promise<void> {
  const locked = await lockGroup(db, groupId)
  if (!locked) return

  const group = await getGroup(db, groupId)
  if (group?.phase !== 'wishes') return

  await db.query('DELETE FROM wichteln_participants WHERE id = $1 AND group_id = $2', [userId, groupId])
}

export async function deleteGroup(db: Queryable, groupId: string): Promise<void> {
  await db.query('DELETE FROM wichteln_groups WHERE id = $1', [groupId])
}

export async function startSelection(db: Queryable, groupId: string): Promise<StoreResult> {
  const locked = await lockGroup(db, groupId)
  if (!locked) return { error: 'Gruppe nicht gefunden.', ok: false }

  const group = await getGroup(db, groupId)
  if (!group) return { error: 'Gruppe nicht gefunden.', ok: false }
  if (group.phase !== 'wishes') return { error: 'Die Auswahlphase läuft bereits.', ok: false }
  if (group.users.length < 2 || group.users.some(user => !user.wish)) return { error: 'Es fehlen noch Wünsche oder Teilnehmende.', ok: false }

  await db.query('UPDATE wichteln_groups SET phase = $1 WHERE id = $2', ['selection', groupId])
  return { ok: true, value: undefined }
}

export async function saveWish(db: Queryable, groupId: string, userId: string, wish: Wish): Promise<StoreResult> {
  const locked = await lockGroup(db, groupId)
  if (!locked) return { error: 'Benutzer nicht gefunden.', ok: false }

  const group = await getGroup(db, groupId)
  const user = group?.users.find(candidate => candidate.id === userId)
  if (!group || !user) return { error: 'Benutzer nicht gefunden.', ok: false }
  if (group.phase !== 'wishes') return { error: 'Wünsche können nicht mehr geändert werden.', ok: false }

  await db.query('UPDATE wichteln_participants SET wish_title = $1, wish_description = $2 WHERE id = $3', [wish.title, wish.description, userId])
  return { ok: true, value: undefined }
}

export async function selectWish(db: Queryable, groupId: string, userId: string, ownerId: string): Promise<StoreResult> {
  const locked = await lockGroup(db, groupId)
  if (!locked) return { error: 'Benutzer nicht gefunden.', ok: false }

  const group = await getGroup(db, groupId)
  const user = group?.users.find(candidate => candidate.id === userId)
  if (!group || !user) return { error: 'Benutzer nicht gefunden.', ok: false }
  if (user.selectedWishOf) return { error: 'Du hast bereits einen Wunsch gewählt.', ok: false }
  if (!selectableWishOwners(group, userId).includes(ownerId)) return { error: 'Dieser Wunsch ist nicht mehr verfügbar. Bitte wähle einen anderen.', ok: false }

  try {
    await db.query('UPDATE wichteln_participants SET selected_wish_of = $1 WHERE id = $2', [ownerId, userId])
  } catch (error) {
    if (isUniqueViolation(error)) return { error: 'Dieser Wunsch ist nicht mehr verfügbar. Bitte wähle einen anderen.', ok: false }

    throw error
  }
  return { ok: true, value: undefined }
}

async function lockGroup(db: Queryable, groupId: string): Promise<boolean> {
  const rows = await db.query<{ id: string }>('SELECT id FROM wichteln_groups WHERE id = $1 FOR UPDATE', [groupId])
  return rows.length > 0
}

async function loadGroup(db: Queryable, group: GroupRow): Promise<Group> {
  const users = await db.query<UserRow>(`SELECT ${USER_COLUMNS} FROM ${USER_FROM} WHERE p.group_id = $1 ORDER BY ${USER_ORDER}`, [group.id])
  return mapGroup(group, users)
}

function mapGroup(row: GroupRow, users: UserRow[]): Group {
  return {
    createdAt: toIso(row.created_at),
    id: row.id,
    inviteToken: row.invite_token,
    name: row.name,
    ownerAccountId: row.owner_account_id,
    ownerName: row.owner_name,
    phase: row.phase,
    users: users.map(mapUser),
  }
}

function mapUser(row: UserRow): User {
  return {
    accountId: row.account_id,
    id: row.id,
    name: row.name,
    selectedWishOf: row.selected_wish_of,
    wish: row.wish_title !== null && row.wish_description !== null ? { description: row.wish_description, title: row.wish_title } : null,
  }
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
}

interface AccountRow {
  id: string
  name: string
  email: string | null
  legacy: boolean
}

async function updateProfile(db: Queryable, row: AccountRow, profile: Profile): Promise<Account> {
  let name = profile.name
  if (row.name !== name) {
    try {
      await db.query('UPDATE wichteln_accounts SET name = $1 WHERE id = $2', [name, row.id])
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
      name = row.name
    }
  }
  await db.query('UPDATE wichteln_accounts SET email = $1 WHERE id = $2', [profile.email, row.id])
  return { email: profile.email, id: row.id, legacy: false, name }
}

function suffixed(profile: Profile): string {
  return `${profile.name} (${profile.subject.slice(0, 6)})`
}
