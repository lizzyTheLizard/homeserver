import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { calendarSchema, getMicrosoftCalendarWorker } from './calendar'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { setMicrosoftToken } from '@/app/assistant/_external/microsoft-token'
import { transactional } from '@/app/shared/_external/db/access'
import { connectedUser, graph } from './fakeGraph'

vi.mock('@microsoft/microsoft-graph-client', async importOriginal => (await import('./fakeGraph')).fakeGraphClient(await importOriginal()))

const { TEST_MICROSOFT_REFRESH_TOKEN } = process.env

describe.skipIf(!TEST_MICROSOFT_REFRESH_TOKEN)('microsoft-calendar', () => {
  const token = TEST_MICROSOFT_REFRESH_TOKEN! // oxlint-disable-line
  let user: UserSession

  beforeAll(async () => {
    user = { applications: ['assistant'], email: 'calendar-test@test.com', name: 'Test' }
    await transactional(async db =>
      setMicrosoftToken(db, user.email, {
        access_token: '',
        expires_at: 0,
        refresh_token: token,
      }),
    )
  })

  test('getCalendars returns calendars', async () => {
    const worker = await getMicrosoftCalendarWorker(user)
    await vi.waitFor(
      () => {
        expect(worker.getCalendars().length).toBeGreaterThan(0)
      },
      { timeout: 10000 },
    )
    const calendars = worker.getCalendars()

    expect(calendars[0]).toHaveProperty('id')
    expect(calendars[0]).toHaveProperty('name')
    expect(typeof calendars[0].name).toBe('string')
  })

  test('getAllEvents returns events with Temporal types', async () => {
    const worker = await getMicrosoftCalendarWorker(user)
    const events = worker.getAllEvents()

    expect(Array.isArray(events)).toBe(true)
    for (const event of events) {
      expect(event.start).toBeInstanceOf(Temporal.Instant)
      expect(event.end).toBeInstanceOf(Temporal.Instant)
      expect(event.createdDateTime).toBeInstanceOf(Temporal.Instant)
      expect(event.lastModifiedDateTime).toBeInstanceOf(Temporal.Instant)
      expect(typeof event.subject).toBe('string')
    }
  })

  test('getAllEvents accepts optional date range', async () => {
    const now = Temporal.Now.instant()
    const nextWeek = now.add({ hours: 7 * 24 })
    const worker = await getMicrosoftCalendarWorker(user)
    const events = worker.getAllEvents(now, nextWeek)

    expect(Array.isArray(events)).toBe(true)
  })
})

describe('calendarSchema', () => {
  const calendar = {
    canEdit: true,
    canShare: true,
    canViewPrivateItems: true,
    color: 'auto',
    hexColor: '',
    id: '1',
    isDefaultCalendar: false,
    name: 'Calendar',
  }

  test('accepts calendars without an owner and uses an empty owner', () => {
    const owner = { address: 'owner@test.com', name: 'Owner' }

    expect(calendarSchema.parse({ ...calendar, owner }).owner).toEqual(owner)
    expect(calendarSchema.parse({ ...calendar, owner: null }).owner).toEqual({ address: '', name: '' })
  })
})

describe('calendar worker with a fake Graph', () => {
  const tomorrow = Temporal.Now.instant().add({ hours: 24 }).toString()
  const time = { dateTime: tomorrow, timeZone: 'tzone://Microsoft/Utc' }
  const goodEvent = { end: time, id: 'good', start: time, subject: 'Good' }
  const badEvent = { end: time, id: 'bad', start: { dateTime: 'never', timeZone: 'UTC' }, subject: 'Bad' }
  let responses: Record<string, unknown>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    responses = {
      '/me/calendarView/delta': { '@odata.nextLink': 'next', value: [goodEvent, badEvent] },
      '/me/calendars': { value: [] },
      '/me/calendars/c1/events': goodEvent,
      'calendar-delta': { '@odata.deltaLink': 'calendar-delta', value: [] },
      next: { '@odata.deltaLink': 'calendar-delta', value: [] },
    }
    graph.responses = responses
    graph.sent.length = 0
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('skips an unreadable event, stays connected and asks for UTC on every event request', async ({ task }) => {
    const user = await connectedUser(task.id)
    const worker = await getMicrosoftCalendarWorker(user)
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })

    expect(worker.getAllEvents().map(e => e.id)).toEqual(['good'])
    expect(worker.getProblems()).toMatchObject([{ kind: 'unreadable', message: expect.stringContaining('Bad') as string }])

    await vi.advanceTimersByTimeAsync(15000)
    await vi.waitFor(() => {
      expect(graph.sent.map(s => s.url)).toContain('calendar-delta')
    })
    await worker.createEvent(user, 'c1', 'New', Temporal.Now.instant(), Temporal.Now.instant())

    const eventRequests = graph.sent.filter(s => s.url !== '/me/calendars')
    expect(eventRequests.map(s => s.url)).toEqual(['/me/calendarView/delta', 'next', 'calendar-delta', '/me/calendars/c1/events'])
    expect(eventRequests.every(s => s.prefer === 'outlook.timezone="UTC"')).toBe(true)
  })

  test('reloads on a partial update and removes the problem once the data is readable', async ({ task }) => {
    const worker = await getMicrosoftCalendarWorker(await connectedUser(task.id))
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })
    responses['calendar-delta'] = { value: [{ id: 'good', isCancelled: true }] }
    responses['/me/calendarView/delta'] = { '@odata.deltaLink': 'calendar-delta', value: [goodEvent] }

    await vi.advanceTimersByTimeAsync(15000)

    await vi.waitFor(() => {
      expect(worker.getProblems()).toEqual([])
    })
    expect(worker.getStatus()).toBe('connected')
    expect(worker.getAllEvents().map(e => e.id)).toEqual(['good'])
  })

  test('reports a failed fetch until a fetch succeeds', async ({ task }) => {
    responses['/me/calendars'] = undefined
    const worker = await getMicrosoftCalendarWorker(await connectedUser(task.id))
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('error')
    })
    expect(worker.getProblems()).toMatchObject([{ kind: 'sync' }])

    responses['/me/calendars'] = { value: [] }
    await vi.advanceTimersByTimeAsync(15000)

    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })
    expect(worker.getProblems().filter(p => p.kind === 'sync')).toEqual([])
  })
})
