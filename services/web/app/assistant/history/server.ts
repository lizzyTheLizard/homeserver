'use server'
import { findRecentChats } from '../_data/Message'
import type { ChatSummary } from '../_data/Message'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

export async function loadHistory(): Promise<ChatSummary[]> {
  const user = await getAuthenticatedUserSession('assistant')
  return nontransactional(async c => findRecentChats(c, user.email))
}
