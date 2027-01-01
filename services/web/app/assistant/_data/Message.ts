import { randomUUID } from 'node:crypto'
import type { Queryable } from '@/app/shared/_external/db/access'
import { logEvent } from '@/app/shared/_data/Event'

const MAX_TITLE_LENGTH = 100

export interface Message {
  id: string
  role: 'system' | 'user' | 'assistant'
  parts: MessagePart[]
}

/** A piece of a message, for example a text or a tool call. Stored as it is. */
export interface MessagePart {
  type: string
  [field: string]: unknown
}

export async function createChat(client: Queryable, ownerEmail: string): Promise<string> {
  const id = randomUUID()
  await client.query('INSERT INTO assistant_chat (id, owner_email, messages) VALUES ($1, $2, $3)', [id, ownerEmail, '[]'])
  await logEvent(client, 'INFO', `Assistant chat ${id} created by ${ownerEmail}`)
  return id
}

export interface ChatSummary {
  id: string
  title: string
  updated_at: string
}

/** The user's chats of the last 30 days which contain a message of the user, latest activity first. */
export async function findRecentChats(client: Queryable, ownerEmail: string): Promise<ChatSummary[]> {
  const result = await client.query<{ id: string; messages: Message[]; updated_at: string }>(
    `SELECT id, messages, updated_at FROM assistant_chat
     WHERE owner_email = $1 AND updated_at >= NOW() - INTERVAL '30 days'
     ORDER BY assistant_chat.updated_at DESC`,
    [ownerEmail],
  )
  return result.rows.flatMap(({ id, messages, updated_at }) => {
    const first = messages.find(message => message.role === 'user')
    return first ? [{ id, title: toTitle(first), updated_at }] : []
  })
}

/** Returns the messages of the chat, or undefined when it does not exist or belongs to somebody else. */
export async function findMessages(client: Queryable, id: string, ownerEmail: string): Promise<Message[] | undefined> {
  const result = await client.query<{ messages: Message[] }>('SELECT messages FROM assistant_chat WHERE id = $1 AND owner_email = $2', [id, ownerEmail])
  return result.rows.at(0)?.messages
}

export async function saveMessages(client: Queryable, id: string, ownerEmail: string, messages: Message[]): Promise<void> {
  const params = [id, ownerEmail, JSON.stringify(messages)]
  await client.query('UPDATE assistant_chat SET messages = $3, updated_at = NOW() WHERE id = $1 AND owner_email = $2', params)
}

function toTitle(message: Message): string {
  const text = message.parts.map(part => (typeof part.text === 'string' ? part.text : '')).join(' ')
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH)
}
