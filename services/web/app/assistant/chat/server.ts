'use server'
import { createChat } from '../_data/Message'
import { transactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

export async function createNewChat(): Promise<string> {
  const user = await getAuthenticatedUserSession('assistant')
  return transactional(async tx => createChat(tx, user.email))
}
