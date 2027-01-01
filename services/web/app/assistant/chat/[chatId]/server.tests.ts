import { describe, expect, test, vi } from 'vitest'
import { createChat } from '../../_data/Message'
import { loadChat } from './server'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

vi.mock('@/app/shared/auth/auth', () => ({ getAuthenticatedUserSession: vi.fn() }))

function signIn(email: string, applications = ['assistant']): void {
  vi.mocked(getAuthenticatedUserSession).mockImplementation(async app => {
    if (app && !applications.includes(app)) throw new Error('Unauthorized application')
    return Promise.resolve({ applications, email, name: 'A' })
  })
}

describe('loadChat', () => {
  test('loads an own chat', async ({ task }) => {
    signIn(task.id)
    const id = await nontransactional(async c => createChat(c, task.id))

    expect(await loadChat(id)).toEqual([])
  })

  test('does not find an unknown chat or one of another user', async ({ task }) => {
    signIn(task.id)
    const id = await nontransactional(async c => createChat(c, 'other@test.com'))

    expect(await loadChat(id)).toBeUndefined()
    expect(await loadChat('unknown')).toBeUndefined()
  })

  test('is refused without the assistant application', async ({ task }) => {
    signIn(task.id, ['startpage'])

    await expect(loadChat('any')).rejects.toThrow('Unauthorized application')
  })
})
