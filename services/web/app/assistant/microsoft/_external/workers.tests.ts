import { beforeEach, describe, expect, test, vi } from 'vitest'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { getMicrosoftCalendarWorker } from './calendar'
import { getMicrosoftMailWorker } from './mail'
import { getMicrosoftTodoWorker } from './todo'
import { readMicrosoftStatus } from './status'
import { setMicrosoftToken } from '@/app/assistant/_external/microsoft-token'
import { transactional } from '@/app/shared/_external/db/access'

const graph = vi.hoisted(() => ({ respond: vi.fn<(url: string) => unknown>(), sent: [] as { url: string; prefer?: string }[] }))

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), silly: vi.fn(), warn: vi.fn() } }))
vi.mock('@microsoft/microsoft-graph-client', () => ({ Client: { init: () => ({ api: fakeRequest }) } }))

const tomorrow = Temporal.Now.instant().add({ hours: 24 }).toString()
const time = { dateTime: tomorrow, timeZone: 'tzone://Microsoft/Utc' }
const goodEvent = { end: time, id: 'good', start: time, subject: 'Good' }
const badEvent = { end: time, id: 'bad', start: { dateTime: 'never', timeZone: 'UTC' }, subject: 'Bad' }
const goodMessage = {
  bodyPreview: '',
  from: { emailAddress: { address: 'a@b.c' } },
  id: 'm1',
  isRead: false,
  receivedDateTime: tomorrow,
  subject: 'Hi',
  toRecipients: [],
}
const goodTask = { createdDateTime: tomorrow, id: 't1', importance: 'low', lastModifiedDateTime: tomorrow, status: 'notStarted', title: 'Task' }
const list = { displayName: 'List', id: 'l1', isOwner: true, isShared: false }

let responses: Record<string, unknown>

beforeEach(() => {
  graph.sent.length = 0
  responses = {
    '/me': { displayName: 'A', id: '1', mail: 'a@b.c', userPrincipalName: 'a@b.c' },
    '/me/calendarView/delta': { '@odata.nextLink': 'next', value: [goodEvent, badEvent] },
    '/me/calendars': { value: [] },
    '/me/calendars/c1/events': goodEvent,
    '/me/mailFolders/inbox/messages/delta': { '@odata.deltaLink': 'mail-delta', value: [goodMessage, { id: 'm2', subject: 'Broken' }] },
    '/me/todo/lists': { value: [list, { id: 'l2' }] },
    '/me/todo/lists/l1/tasks/delta': { '@odata.deltaLink': 'task-delta', value: [goodTask, { id: 't2', title: 'Broken' }] },
    'calendar-delta': { '@odata.deltaLink': 'calendar-delta', value: [] },
    'mail-delta': { '@odata.deltaLink': 'mail-delta', value: [] },
    next: { '@odata.deltaLink': 'calendar-delta', value: [] },
    'task-delta': { '@odata.deltaLink': 'task-delta', value: [] },
  }
  graph.respond.mockImplementation(url => responses[url])
})

describe('calendar worker', () => {
  test('skips an unreadable event, stays connected and asks for UTC on every event request', async ({ task }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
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
    vi.useRealTimers()
  })

  test('reloads on a partial update and removes the problem once the data is readable', async ({ task }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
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
    vi.useRealTimers()
  })

  test('reports a failed fetch until a fetch succeeds', async ({ task }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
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
    vi.useRealTimers()
  })
})

describe('mail and todo workers', () => {
  test('a bad message leaves the others readable', async ({ task }) => {
    const worker = await getMicrosoftMailWorker(await connectedUser(task.id))
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })

    expect(worker.getInboxMessages().map(m => m.id)).toEqual(['m1'])
    expect(worker.getProblems()).toMatchObject([{ area: 'mail', kind: 'unreadable' }])
  })

  test('a bad list and a bad task leave the others readable', async ({ task }) => {
    const worker = await getMicrosoftTodoWorker(await connectedUser(task.id))
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })

    expect(worker.getAllTasks().map(t => t.id)).toEqual(['t1'])
    expect(worker.getProblems().map(p => p.kind)).toEqual(['unreadable', 'unreadable'])
  })

  test('the status carries the problems of all three workers', async ({ task }) => {
    const user = await connectedUser(task.id)

    await vi.waitFor(async () => {
      const status = await readMicrosoftStatus(user)
      expect(status.problems.map(p => p.area).toSorted()).toEqual(['calendar', 'mail', 'tasks', 'tasks'])
    })
  })
})

async function connectedUser(id: string): Promise<UserSession> {
  const user = { applications: ['assistant'], email: `${id}@test.com`, name: 'A' }
  const token = { access_token: 'a', expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r' }
  await transactional(async db => setMicrosoftToken(db, user.email, token))
  return user
}

function fakeRequest(url: string) {
  let prefer: string | undefined
  async function send(): Promise<unknown> {
    graph.sent.push({ prefer, url })
    return Promise.resolve(graph.respond(url))
  }
  const request = {
    get: send,
    header: (_name: string, value: string) => {
      prefer = value
      return request
    },
    post: send,
    query: () => request,
    select: () => request,
  }
  return request
}
