import { describe, expect, test, vi } from 'vitest'

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), silly: vi.fn(), warn: vi.fn() } }))

import { readMicrosoftConnectionStatus, readMicrosoftStatus } from './status'
import { getUserInfo } from './graph'

describe('without a Microsoft token', () => {
  test('getUserInfo answers undefined instead of failing', async ({ task }) => {
    const user = { applications: ['startpage'], email: `${task.id}@test.com`, name: 'A' }
    expect(await getUserInfo(user)).toBeUndefined()
  })

  test('the status reports the account as not connected', async ({ task }) => {
    const user = { applications: ['startpage'], email: `${task.id}@test.com`, name: 'A' }
    const status = await readMicrosoftStatus(user)
    expect(status).toMatchObject({ connected: false, events: [], mailStatus: 'connecting', messages: [], todos: [] })
    expect(await readMicrosoftConnectionStatus(user)).toEqual({ calendarStatus: 'connecting', mailStatus: 'connecting', todoStatus: 'connecting' })
  })
})
