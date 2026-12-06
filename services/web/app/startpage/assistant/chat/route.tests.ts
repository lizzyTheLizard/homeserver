import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { AssistantEvent } from './types'

const { mockGetUserSession, mockInit, mockSend } = vi.hoisted(() => ({ mockGetUserSession: vi.fn(), mockInit: vi.fn(), mockSend: vi.fn() }))

vi.mock('@/app/shared/auth/auth', () => ({ getUserSession: mockGetUserSession }))
vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))
vi.mock('./assistant', () => ({
  createAssistantInstance: () => {
    const listeners: ((event: AssistantEvent) => void)[] = []
    function emit(event: AssistantEvent) {
      listeners.forEach(l => l(event))
    }
    return {
      init: async (ctx: unknown) => mockInit(ctx, emit) as Promise<void>,
      off: (l: (event: AssistantEvent) => void) => listeners.splice(listeners.indexOf(l), 1),
      on: (l: (event: AssistantEvent) => void) => listeners.push(l),
      send: async (message: string, signal?: AbortSignal) => mockSend(message, signal, emit) as Promise<void>,
    }
  },
}))

import { POST as handler } from './route'

const user = { applications: ['startpage'], email: 'a@test.com', name: 'A' }
const location = { lat: 1, lon: 2 }

beforeEach(() => {
  globalThis.assistantConversations = undefined
  vi.clearAllMocks()
  mockGetUserSession.mockResolvedValue(user)
  mockInit.mockImplementation(async (_ctx: unknown, emit: (e: AssistantEvent) => void) => {
    emit({ chunk: 'Hello', type: 'stream_response' })
    emit({ type: 'finished_response' })
    emit({ actions: ['a'], type: 'got_actions' })
    return Promise.resolve()
  })
})

async function post(body: unknown): Promise<Response> {
  return handler(new Request('http://localhost/startpage/assistant/chat', { body: JSON.stringify(body), method: 'POST' }))
}

async function events(response: Response): Promise<Record<string, unknown>[]> {
  const text = await response.text()
  return text
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as Record<string, unknown>)
}

async function start(): Promise<string> {
  const [initialized] = await events(await post({ initialContext: { location }, type: 'start' }))
  return initialized.uuid as string
}

describe('POST /startpage/assistant/chat', () => {
  test('start streams the identifier followed by the opening message', async () => {
    const response = await post({ initialContext: { location }, type: 'start' })
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('application/x-ndjson')
    const list = await events(response)
    expect(list.map(e => e.type)).toEqual(['initialized', 'stream_response', 'finished_response', 'got_actions'])
    expect(mockInit).toHaveBeenCalledWith({ location }, expect.any(Function))
  })

  test('a message streams tool call, answer and actions in order', async () => {
    const uuid = await start()
    mockSend.mockImplementation(async (_m: string, _s: unknown, emit: (e: AssistantEvent) => void) => {
      emit({ type: 'tool_call' })
      emit({ chunk: 'Hi', type: 'stream_response' })
      emit({ type: 'finished_response' })
      emit({ actions: [], type: 'got_actions' })
      return Promise.resolve()
    })
    const list = await events(await post({ message: 'hello', type: 'message', uuid }))
    expect(list.map(e => e.type)).toEqual(['tool_call', 'stream_response', 'finished_response', 'got_actions'])
    expect(mockSend).toHaveBeenCalledWith('hello', expect.any(AbortSignal), expect.any(Function))
  })

  test('a failing answer ends with an error event', async () => {
    const uuid = await start()
    mockSend.mockRejectedValue(new Error('model down'))
    const list = await events(await post({ message: 'hello', type: 'message', uuid }))
    expect(list.at(-1)).toMatchObject({ type: 'error' })
  })

  test('a failing start ends with an error event and discards the conversation', async () => {
    mockInit.mockRejectedValue(new Error('no context'))
    const list = await events(await post({ initialContext: { location }, type: 'start' }))
    expect(list.map(e => e.type)).toEqual(['initialized', 'error'])
    const response = await post({ message: 'x', type: 'message', uuid: list[0].uuid })
    expect(response.status).toBe(410)
  })

  test('answers 401 without a session', async () => {
    mockGetUserSession.mockResolvedValue(undefined)
    expect((await post({ initialContext: { location }, type: 'start' })).status).toBe(401)
  })

  test('answers 403 without the start page application', async () => {
    mockGetUserSession.mockResolvedValue({ ...user, applications: [] })
    expect((await post({ initialContext: { location }, type: 'start' })).status).toBe(403)
    expect(mockInit).not.toHaveBeenCalled()
  })

  test('answers 400 for an invalid body', async () => {
    expect((await post({ type: 'nonsense' })).status).toBe(400)
    expect((await handler(new Request('http://localhost/x', { body: 'not json', method: 'POST' }))).status).toBe(400)
  })

  test('answers 410 for an unknown conversation and for another user', async () => {
    expect((await post({ message: 'x', type: 'message', uuid: 'nope' })).status).toBe(410)
    const uuid = await start()
    mockGetUserSession.mockResolvedValue({ ...user, email: 'other@test.com' })
    expect((await post({ message: 'x', type: 'message', uuid })).status).toBe(410)
  })

  test('answers 409 while the previous answer is still running', async () => {
    const uuid = await start()
    let finish: () => void = noop
    mockSend.mockImplementation(async () => new Promise<void>(resolve => (finish = resolve)))
    const first = await post({ message: 'one', type: 'message', uuid })
    expect((await post({ message: 'two', type: 'message', uuid })).status).toBe(409)
    finish()
    await events(first)
    mockSend.mockResolvedValue(undefined)
    expect((await post({ message: 'three', type: 'message', uuid })).status).toBe(200)
  })
})

function noop(): void {
  return undefined
}
