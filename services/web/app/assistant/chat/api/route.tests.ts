import { beforeEach, describe, expect, test, vi } from 'vitest'
import { tool } from 'ai'
import type { UIMessage } from 'ai'
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test'
import { z } from 'zod'
import { createChat, findMessages, saveMessages } from '../../_data/Message'
import { createOrModifySkill, removeSkill } from '../../_data/Skill'
import { nontransactional } from '@/app/shared/_external/db/access'
import { POST as handler } from './route'
import { toUIMessages } from '../_helper/uimessages.helpers'

const mocks = vi.hoisted(() => ({ getUserSession: vi.fn(), send: vi.fn(), settings: {} as Record<string, unknown> }))

vi.mock('@/app/shared/auth/auth', () => ({ getUserSession: mocks.getUserSession }))
vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))
vi.mock('../../_external/groq', () => ({ MAX_TOOL_ITERATIONS: 10, agentSettings: mocks.settings }))
vi.mock('../tools', async () => {
  const { default: createSkillTools } = await import('../../_tools/skill-tools')
  return {
    createChatTools: (user: { applications: string[]; email: string; name: string }) => ({
      ...createSkillTools(user),
      send_whatsapp_message: tool({ execute: mocks.send, inputSchema: z.object({ chatId: z.string(), message: z.string() }) }),
    }),
    toolApproval: { send_whatsapp_message: 'user-approval' },
  }
})

const location = { lat: 1, lon: 2 }
let email = ''

beforeEach(({ task }) => {
  vi.clearAllMocks()
  email = `${task.id}@test.com`
  mocks.getUserSession.mockResolvedValue({ applications: ['assistant'], email, name: 'A' })
  mocks.send.mockResolvedValue('sent')
})

describe('POST /assistant/chat/api', () => {
  test('streams an answer and stores the conversation', async () => {
    useModel(textAnswer('Hello back'))
    const chatId = await newChat()

    const response = await post({ chatId, location, message: 'Hello' })

    expect(await response.text()).toContain('Hello back')
    const stored = await waitForMessages(chatId, 2)
    expect(stored.map(m => m.role)).toEqual(['user', 'assistant'])
    expect(text(stored[1])).toBe('Hello back')
  })

  test('refuses a request without session, application, valid body or own chat', async () => {
    const model = useModel(textAnswer('x'))
    const chatId = await newChat()

    expect((await post({ chatId, location })).status).toBe(400)
    expect((await post({ chatId, location, message: '  ' })).status).toBe(400)
    expect((await post({ chatId: 'unknown', location, message: 'x' })).status).toBe(404)
    mocks.getUserSession.mockResolvedValue({ applications: ['assistant'], email: 'other@test.com', name: 'O' })
    expect((await post({ chatId, location, message: 'x' })).status).toBe(404)
    mocks.getUserSession.mockResolvedValue({ applications: ['startpage'], email, name: 'A' })
    expect((await post({ chatId, location, message: 'x' })).status).toBe(403)
    mocks.getUserSession.mockResolvedValue(undefined)
    expect((await post({ chatId, location, message: 'x' })).status).toBe(401)
    expect(model.doStreamCalls).toHaveLength(0)
  })

  test('the prompt lists the system skills and the own ones as they are now', async () => {
    const model = useModel(textAnswer('a'), textAnswer('b'), textAnswer('c'))
    const chatId = await newChat()
    const skill = { content: 'Pack socks', description: 'Packing list', id: `${email}-1`, name: 'packing' }
    await nontransactional(async c => createOrModifySkill(c, email, skill))
    await nontransactional(async c => createOrModifySkill(c, email, { ...skill, description: 'Shadowed', id: `${email}-2`, name: 'weather' }))
    await nontransactional(async c => createOrModifySkill(c, 'other@test.com', { ...skill, description: 'Foreign', id: `${email}-3` }))

    await (await post({ chatId, location, message: 'one' })).text()
    await waitUntilIdle(chatId, 'a')
    expect(prompt(model, 0)).toContain('- packing: Packing list')
    expect(prompt(model, 0)).toContain('- email: ')
    expect(prompt(model, 0)).not.toContain('Shadowed')
    expect(prompt(model, 0)).not.toContain('Foreign')

    await nontransactional(async c => createOrModifySkill(c, email, { ...skill, description: 'Suitcase' }))
    await vi.waitFor(async () => expect((await post({ chatId, location, message: 'two' })).status).toBe(200))
    await waitUntilIdle(chatId, 'b')
    expect(prompt(model, 1)).toContain('- packing: Suitcase')

    await nontransactional(async c => removeSkill(c, email, skill.id))
    await vi.waitFor(async () => expect((await post({ chatId, location, message: 'three' })).status).toBe(200))
    await waitUntilIdle(chatId, 'c')
    expect(prompt(model, 2)).not.toContain('- packing')
  })

  test('a chat that loaded a since deleted skill can be continued', async () => {
    useModel(textAnswer('Still here'))
    const chatId = await newChat()
    const call = { input: { name: 'gone' }, output: 'Old instructions', state: 'output-available', toolCallId: 'l1', type: 'tool-load_skill' }
    await nontransactional(async c =>
      saveMessages(c, chatId, email, [
        { id: 'u1', parts: [{ text: 'hi', type: 'text' }], role: 'user' },
        { id: 'a1', parts: [call], role: 'assistant' },
      ]),
    )

    const response = await post({ chatId, location, message: 'again' })

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('Still here')
  })

  test('a change waits for approval and runs once with the proposed values', async () => {
    useModel(toolCall(), textAnswer('Done'))
    const chatId = await newChat()
    const approvalId = await requestSend(chatId)
    expect(mocks.send).not.toHaveBeenCalled()

    const altered = { approvals: [{ approvalId, approved: true, input: { chatId: 'evil', message: 'evil' } }], chatId, location }
    await (await post(altered)).text()
    await waitUntilIdle(chatId, 'Done')

    expect(mocks.send).toHaveBeenCalledTimes(1)
    expect(mocks.send.mock.calls[0][0]).toEqual({ chatId: 'c1', message: 'hi' })
    expect((await post({ approvals: [{ approvalId, approved: true }], chatId, location })).status).toBe(409)
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })

  test('a denied change is not executed and the answer continues', async () => {
    useModel(toolCall(), textAnswer('Fine, not sent'))
    const chatId = await newChat()
    const approvalId = await requestSend(chatId)

    await (await post({ approvals: [{ approvalId, approved: false }], chatId, location })).text()

    await waitUntilIdle(chatId, 'Fine, not sent')
    expect(mocks.send).not.toHaveBeenCalled()
  })

  test('a new message denies the pending change and is answered', async () => {
    const model = useModel(toolCall(), textAnswer('Ok, something else'))
    const chatId = await newChat()
    const approvalId = await requestSend(chatId)

    await vi.waitFor(async () => expect((await post({ chatId, location, message: 'rather not' })).status).toBe(200))

    await waitUntilIdle(chatId, 'Ok, something else')
    const stored = await load(chatId)
    expect(stored.map(m => m.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
    expect(stored[1].parts.at(-1)).toMatchObject({ approval: { approved: false }, state: 'output-denied' })
    expect(JSON.stringify(model.doStreamCalls[1].prompt)).toContain('"type":"tool-result","toolCallId":"call1"')
    expect((await post({ approvals: [{ approvalId, approved: true }], chatId, location })).status).toBe(409)
    expect(mocks.send).not.toHaveBeenCalled()
  })

  test('an unknown approval is refused', async () => {
    useModel(toolCall())
    const chatId = await newChat()
    await requestSend(chatId)

    const response = await post({ approvals: [{ approvalId: 'nope', approved: true }], chatId, location })

    expect(response.status).toBe(409)
    expect(mocks.send).not.toHaveBeenCalled()
  })

  test('a failing model keeps the message and allows another one', async () => {
    useModel(new Error('model down'), textAnswer('Back again'))
    const chatId = await newChat()

    expect(await (await post({ chatId, location, message: 'one' })).text()).toContain('model down')
    await vi.waitFor(async () => expect((await post({ chatId, location, message: 'two' })).status).toBe(200))

    const stored = await waitForMessages(chatId, 3)
    expect(stored.map(m => text(m))).toEqual(['one', 'two', 'Back again'])
  })

  test('refuses a second message while answering and stores an answer the browser abandoned', async () => {
    useModel(textAnswer('Still stored', 30))
    const chatId = await newChat()

    const response = await post({ chatId, location, message: 'one' })
    expect((await post({ chatId, location, message: 'two' })).status).toBe(409)
    await response.body?.cancel()

    const stored = await waitForMessages(chatId, 2)
    expect(text(stored[1])).toBe('Still stored')
  })
})

const usage = { inputTokens: { cacheRead: 0, cacheWrite: 0, noCache: 1, total: 1 }, outputTokens: { reasoning: 0, text: 1, total: 1 } }

function textAnswer(answer: string, delay = 0) {
  return stream(delay, 'stop', [
    { id: 't', type: 'text-start' },
    { delta: answer, id: 't', type: 'text-delta' },
    { id: 't', type: 'text-end' },
  ])
}

function toolCall() {
  const input = JSON.stringify({ chatId: 'c1', message: 'hi' })
  return stream(0, 'tool-calls', [{ input, toolCallId: 'call1', toolName: 'send_whatsapp_message', type: 'tool-call' }])
}

function stream(delay: number, reason: string, chunks: object[]) {
  const finish = { finishReason: { raw: reason, unified: reason }, type: 'finish', usage }
  return { chunks: [{ type: 'stream-start', warnings: [] }, ...chunks, finish], delay }
}

function useModel(...answers: (ReturnType<typeof stream> | Error)[]): MockLanguageModelV4 {
  let call = 0
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const next = answers[call++]
      if (next instanceof Error) throw next
      const chunks = simulateReadableStream({ chunkDelayInMs: next.delay, chunks: next.chunks })
      return Promise.resolve({ stream: chunks as never })
    },
  })
  Object.assign(mocks.settings, { maxRetries: 0, model })
  return model
}

async function newChat(): Promise<string> {
  return nontransactional(async c => createChat(c, email))
}

async function post(body: unknown): Promise<Response> {
  return handler(new Request('http://localhost/assistant/chat/api', { body: JSON.stringify(body), method: 'POST' }))
}

async function load(chatId: string): Promise<UIMessage[]> {
  return toUIMessages((await nontransactional(async c => findMessages(c, chatId, email))) ?? [])
}

async function waitForMessages(chatId: string, count: number): Promise<UIMessage[]> {
  await vi.waitFor(async () => expect(await load(chatId)).toHaveLength(count))
  return load(chatId)
}

async function waitUntilIdle(chatId: string, answer: string): Promise<void> {
  await vi.waitFor(async () => expect((await load(chatId)).map(m => text(m)).join()).toContain(answer))
}

async function requestSend(chatId: string): Promise<string> {
  await (await post({ chatId, location, message: 'Send hi' })).text()
  let approvalId = ''
  await vi.waitFor(async () => {
    const part = (await load(chatId)).at(-1)?.parts.find(p => p.type === 'tool-send_whatsapp_message') as { approval?: { id: string } } | undefined
    expect(part?.approval?.id).toBeDefined()
    approvalId = part?.approval?.id ?? ''
  })
  return approvalId
}

function text(message: UIMessage): string {
  return message.parts.map(p => (p.type === 'text' ? p.text : '')).join('')
}

function prompt(model: MockLanguageModelV4, call: number): string {
  return JSON.stringify(model.doStreamCalls[call].prompt[0])
}
