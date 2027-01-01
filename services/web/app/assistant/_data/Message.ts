import { randomUUID } from 'node:crypto'
import type { Queryable } from '@/app/shared/_external/db/access'
import { logEvent } from '@/app/shared/_data/Event'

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

/** Returns the messages of the chat, or undefined when it does not exist or belongs to somebody else. */
export async function findMessages(client: Queryable, id: string, ownerEmail: string): Promise<Message[] | undefined> {
  const result = await client.query<{ messages: Message[] }>('SELECT messages FROM assistant_chat WHERE id = $1 AND owner_email = $2', [id, ownerEmail])
  return result.rows.at(0)?.messages
}

export async function saveMessages(client: Queryable, id: string, ownerEmail: string, messages: Message[]): Promise<void> {
  const params = [id, ownerEmail, JSON.stringify(messages)]
  await client.query('UPDATE assistant_chat SET messages = $3, updated_at = NOW() WHERE id = $1 AND owner_email = $2', params)
}
