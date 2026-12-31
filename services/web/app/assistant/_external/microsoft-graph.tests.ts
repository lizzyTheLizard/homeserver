import { describe, expect, test, vi } from 'vitest'

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), silly: vi.fn(), warn: vi.fn() } }))

import { readMicrosoftConnectionStatus, readMicrosoftStatus } from '../microsoft/_external/status'
import { getUserInfo, identifyItem, readItem, toInstant, toPlainDate } from './microsoft-graph'
import { summarizeProblems } from './microsoft-problems'
import { logger } from '@/app/shared/logger'
import { z } from 'zod'

describe('without a Microsoft token', () => {
  test('getUserInfo answers undefined instead of failing', async ({ task }) => {
    const user = { applications: ['assistant'], email: `${task.id}@test.com`, name: 'A' }
    expect(await getUserInfo(user)).toBeUndefined()
  })

  test('the status reports the account as not connected', async ({ task }) => {
    const user = { applications: ['assistant'], email: `${task.id}@test.com`, name: 'A' }
    const status = await readMicrosoftStatus(user)
    expect(status).toMatchObject({ connected: false, events: [], mailStatus: 'connecting', messages: [], problems: [], todos: [] })
    expect(await readMicrosoftConnectionStatus(user)).toEqual({
      calendarStatus: 'connecting',
      mailStatus: 'connecting',
      problems: [],
      todoStatus: 'connecting',
    })
  })
})

describe('toInstant', () => {
  test.each([
    ['2026-07-24T11:00:00.0000000Z', 'tzone://Microsoft/Utc', '2026-07-24T11:00:00Z'],
    ['2026-07-24T11:00:00.0000000', 'tzone://Microsoft/Utc', '2026-07-24T11:00:00Z'],
    ['2026-07-24T11:00:00+02:00', 'Unknown Zone', '2026-07-24T09:00:00Z'],
    ['2026-07-24T11:00:00', 'Europe/Zurich', '2026-07-24T09:00:00Z'],
    ['2026-07-24T11:00:00', 'W. Europe Standard Time', '2026-07-24T09:00:00Z'],
    ['2026-07-24T11:00:00', 'UTC', '2026-07-24T11:00:00Z'],
  ])('reads %s in %s', (dateTime, timeZone, expected) => {
    expect(toInstant(dateTime, timeZone).toString()).toBe(expected)
  })

  test('reads an unknown zone as UTC and reports it', () => {
    const onUnknownZone = vi.fn()

    expect(toInstant('2026-07-24T11:00:00', 'Unknown Zone', onUnknownZone).toString()).toBe('2026-07-24T11:00:00Z')
    expect(onUnknownZone).toHaveBeenCalledWith('Unknown Zone')
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Unknown Zone'))
  })

  test('toPlainDate takes the date of a time with Z', () => {
    expect(toPlainDate('2026-07-24T00:00:00.0000000Z').toString()).toBe('2026-07-24')
  })
})

describe('readItem', () => {
  const schema = z.object({ id: z.string(), value: z.number() })

  test('skips an unreadable item, logs no content and names it in the problem', () => {
    const { value, problems } = readItem({ id: '1', subject: 'Secret meeting', value: 'x' }, 'calendar', schema, item => item)

    expect(value).toBeUndefined()
    expect(problems).toMatchObject([{ area: 'calendar', itemId: '1', kind: 'unreadable' }])
    expect(problems[0].message).toContain('Secret meeting')
    expect(vi.mocked(logger.warn).mock.lastCall?.[0]).not.toContain('Secret meeting')
    expect(summarizeProblems(problems)).toBe('Calendar: 1 item could not be read')
  })

  test('returns a readable item without problems', () => {
    expect(readItem({ id: '1', value: 2 }, 'mail', schema, item => item)).toEqual({ problems: [], value: { id: '1', value: 2 } })
  })

  test('identifies an item without id', () => {
    expect(identifyItem('nonsense').id).not.toBe('')
  })
})
