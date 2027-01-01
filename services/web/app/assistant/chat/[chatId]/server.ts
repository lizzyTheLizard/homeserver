'use server'
import type { UIMessage } from 'ai'
import { findMessages } from '../../_data/Message'
import { toUIMessages } from '../_helper/uimessages.helpers'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

export async function loadChat(chatId: string): Promise<UIMessage[] | undefined> {
  const user = await getAuthenticatedUserSession('assistant')
  const messages = await nontransactional(async c => findMessages(c, chatId, user.email))
  if (!messages) return undefined
  return toUIMessages(messages)
}
