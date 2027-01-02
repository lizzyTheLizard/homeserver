'use server'
import { toResponse } from '@/app/shared/_helper/ActionResponse'
import type { ActionResponse } from '@/app/shared/_helper/ActionResponse'
import type { Chat, Message, SyncStatus } from '../_external/waha-types'
import {
  archiveWhatsappChat,
  disconnectWhatsapp,
  getWhatsappChats,
  getWhatsappMessages,
  getWhatsappStatus,
  sendWhatsappMessage,
  startWhatsapp,
} from '../_external/waha'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { logger } from '@/app/shared/logger'

export async function loadData(): Promise<{ chats: Chat[]; status: SyncStatus; error?: string }> {
  const user = await getAuthenticatedUserSession('assistant')
  let status: SyncStatus
  try {
    status = await startWhatsapp(user.email)
  } catch (error: unknown) {
    return { chats: [], error: reportError('start WhatsApp', error), status: { type: 'closed' } }
  }
  if (status.type !== 'connected') return { chats: [], status }
  try {
    return { chats: await getWhatsappChats(user.email), status }
  } catch (error: unknown) {
    return { chats: [], error: reportError('load the WhatsApp chats', error), status }
  }
}

export async function loadMessages(chatId: string): ActionResponse<Message[]> {
  const user = await getAuthenticatedUserSession('assistant')
  return toResponse(withUser(async email => getWhatsappMessages(email, chatId), user.email))
}

export async function getStatus(): ActionResponse<SyncStatus> {
  return toResponse(withUser(async user => getWhatsappStatus(user)))
}

export async function archiveChat(chatJid: string, archived: boolean): ActionResponse<void> {
  return toResponse(withUser(async user => archiveWhatsappChat(user, chatJid, archived)))
}

export async function sendChatMessage(chatJid: string, text: string): ActionResponse<void> {
  return toResponse(withUser(async user => sendWhatsappMessage(user, chatJid, text)))
}

export async function disconnectAccount(): ActionResponse<void> {
  return toResponse(withUser(async user => disconnectWhatsapp(user)))
}

async function withUser<T>(fn: (email: string) => Promise<T>, knownEmail?: string): Promise<T> {
  const email = knownEmail ?? (await getAuthenticatedUserSession('assistant')).email
  try {
    return await fn(email)
  } catch (error: unknown) {
    reportError('call WhatsApp', error)
    throw error
  }
}

function reportError(action: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  logger.warn(`Could not ${action}: ${message}`)
  return message
}
