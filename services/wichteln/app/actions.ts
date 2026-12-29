'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { clearSession, requireParticipant } from '@/lib/session'
import * as store from '@/lib/store'
import { withTransaction } from '@/lib/db'
import { formString } from '@/lib/form'

export type FormState = { error?: string; ok?: string } | undefined

export async function logout() {
  await clearSession()
  return redirect('/')
}

export async function saveWish(_prev: FormState, formData: FormData): Promise<FormState> {
  const { group, user } = await requireParticipant(formString(formData, 'groupId'))
  const title = formString(formData, 'title').trim()
  const description = formString(formData, 'description').trim()
  if (!title || !description) return { error: 'Bitte Titel und Beschreibung ausfüllen.' }
  if (title.length > 120) return { error: 'Der Titel ist zu lang (max. 120 Zeichen).' }
  if (description.length > 2000) return { error: 'Die Beschreibung ist zu lang (max. 2000 Zeichen).' }

  const result = await withTransaction(async db => store.saveWish(db, group.id, user.id, { description, title }))
  revalidatePath('/', 'layout')
  return result.ok ? { ok: 'Dein Wunsch wurde gespeichert.' } : { error: result.error }
}

export async function selectWish(_prev: FormState, formData: FormData): Promise<FormState> {
  const { group, user } = await requireParticipant(formString(formData, 'groupId'))
  const ownerId = formString(formData, 'ownerId')

  const result = await withTransaction(async db => store.selectWish(db, group.id, user.id, ownerId))
  revalidatePath('/', 'layout')
  return result.ok ? { ok: 'Wunsch gewählt.' } : { error: result.error }
}
