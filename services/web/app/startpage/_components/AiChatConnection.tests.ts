import { AiChatConnection } from './AiChatConnection'
import type { ChatState } from './AiChatConnection'
import { afterEach, describe, expect, test, vi } from 'vitest'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function streamOf(lines: string[], chunkSize = 7): Response {
  const bytes = new TextEncoder().encode(lines.map(l => `${l}\n`).join(''))
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let i = 0; i < bytes.length; i += chunkSize) controller.enqueue(bytes.slice(i, i + chunkSize))
        controller.close()
      },
    }),
  )
}

function setup(...responses: Response[]) {
  const fetchMock = vi.fn()
  for (const r of responses) fetchMock.mockResolvedValueOnce(r)
  globalThis.fetch = fetchMock as typeof fetch
  const connection = new AiChatConnection({ location: { lat: 1, lon: 2 } })
  const messages: string[] = []
  const states: ChatState[] = []
  const actions: string[][] = []
  connection.onNewMessage = m => messages.push(m)
  connection.onStateChange = s => states.push(s)
  connection.onNewActions = a => actions.push(a)
  return { actions, connection, fetchMock, messages, states }
}

const opening = [
  JSON.stringify({ type: 'initialized', uuid: 'u1' }),
  JSON.stringify({ chunk: 'Good ', type: 'stream_response' }),
  JSON.stringify({ chunk: 'morning', type: 'stream_response' }),
  JSON.stringify({ type: 'finished_response' }),
  JSON.stringify({ actions: ['Go'], type: 'got_actions' }),
]

describe('AiChatConnection', () => {
  test('start streams the opening message and becomes ready', async () => {
    const { connection, messages, states, actions } = setup(streamOf(opening))
    connection.start()
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ type: 'ready' }))
    expect(messages).toEqual(['Good morning'])
    expect(actions).toEqual([['Go']])
  })

  test('a message is posted with the conversation identifier', async () => {
    const answer = [
      JSON.stringify({ chunk: 'Hi', type: 'stream_response' }),
      JSON.stringify({ type: 'finished_response' }),
      JSON.stringify({ actions: [], type: 'got_actions' }),
    ]
    const { connection, messages, fetchMock, states } = setup(streamOf(opening), streamOf(answer))
    connection.start()
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ type: 'ready' }))
    connection.sendMessage('hello')
    await vi.waitFor(() => expect(messages).toEqual(['Good morning', 'Hi']))
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({ message: 'hello', type: 'message', uuid: 'u1' })
  })

  test('an interrupted answer is reported and the chat is usable again', async () => {
    const { connection, messages, states } = setup(streamOf(opening), streamOf([JSON.stringify({ chunk: 'Par', type: 'stream_response' })]))
    connection.start()
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ type: 'ready' }))
    connection.sendMessage('hello')
    await vi.waitFor(() => expect(messages).toHaveLength(2))
    expect(messages[1]).toMatch(/Something went wrong/)
    expect(states.at(-1)).toEqual({ type: 'ready' })
  })

  test('a gone conversation cannot be resumed', async () => {
    const { connection, states } = setup(streamOf(opening), new Response('{}', { status: 410 }))
    connection.start()
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ type: 'ready' }))
    connection.sendMessage('hello')
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ type: 'reconnect-impossible' }))
  })

  test.each([
    ['completed answer', opening],
    ['error event', [opening[0], JSON.stringify({ message: 'boom', type: 'error' })]],
    ['interrupted stream', opening.slice(0, 2)],
  ])('no stall is reported after a %s', async (_name, lines) => {
    vi.useFakeTimers()
    const { connection, states } = setup(streamOf(lines))
    connection.start()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(states).not.toContainEqual({ stalled: true, type: 'waiting-for-response' })
    expect(states.at(-1)?.type).not.toBe('waiting-for-response')
  })

  test('a running answer without events is reported as stalled', async () => {
    vi.useFakeTimers()
    const stream = new ReadableStream({ start: controller => controller.enqueue(new TextEncoder().encode(`${opening[0]}\n`)) })
    const { connection, states } = setup(new Response(stream))
    connection.start()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(states.at(-1)).toEqual({ stalled: true, type: 'waiting-for-response' })
    connection.terminate()
  })

  test('terminate aborts the request without reporting an error', async () => {
    globalThis.fetch = vi.fn(
      async (_url: unknown, init?: RequestInit) =>
        new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))),
    ) as typeof fetch
    const connection = new AiChatConnection({ location: { lat: 1, lon: 2 } })
    const messages: string[] = []
    connection.onNewMessage = m => messages.push(m)
    connection.start()
    connection.terminate()
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(messages).toEqual([])
  })
})
