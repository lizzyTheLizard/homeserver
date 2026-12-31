'use server'
import type { UIMessage } from 'ai'
import { findChatMessages } from '../../_chat/store'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

export async function loadChat(chatId: string): Promise<UIMessage[] | undefined> {
  const user = await getAuthenticatedUserSession('assistant')
  return nontransactional(async c => findChatMessages(c, chatId, user.email))
}
