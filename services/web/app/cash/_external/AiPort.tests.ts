import { beforeEach, describe, expect, test, vi } from 'vitest'
import { completeJson } from './AiPort'
import { generateText } from 'ai'

vi.mock('ai', async () => {
  const actual = await vi.importActual<typeof import('ai')>('ai')
  return { ...actual, generateText: vi.fn() }
})

describe('completeJson', () => {
  beforeEach(() => {
    vi.mocked(generateText).mockReset()
  })

  test('sends system and user message with temperature 0 and returns the text', async () => {
    vi.mocked(generateText).mockResolvedValue({ text: '{"suggestions":[]}' } as Awaited<ReturnType<typeof generateText>>)
    const result = await completeJson('system', 'user')
    expect(result).toBe('{"suggestions":[]}')
    const args = vi.mocked(generateText).mock.calls[0][0] as { messages: { role: string; content: string }[]; temperature: number }
    expect(args.temperature).toBe(0)
    expect(args.messages).toEqual([
      { content: 'system', role: 'system' },
      { content: 'user', role: 'user' },
    ])
  })

  test('propagates model errors', async () => {
    vi.mocked(generateText).mockRejectedValue(new Error('boom'))
    await expect(completeJson('s', 'u')).rejects.toThrow('boom')
  })
})
