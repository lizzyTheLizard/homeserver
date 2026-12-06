'use server'
import { findDiscussionByOwner } from '../_data/Discussion';
import type { Discussion } from '../_data/Discussion';
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { nontransactional } from '@/app/shared/_external/db/access'

export async function loadHistory(): Promise<Discussion[]> {
  const user = await getAuthenticatedUserSession('coeditor')
  const discussions = await nontransactional(async c => findDiscussionByOwner(c, user.email))
  return discussions
}
