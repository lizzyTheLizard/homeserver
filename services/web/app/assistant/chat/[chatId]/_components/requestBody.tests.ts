import { describe, expect, test } from 'vitest'
import type { UIMessage } from 'ai'
import { requestBody } from './requestBody'

const location = { lat: 1, lon: 2 }

describe('requestBody', () => {
  test('sends only the new message', () => {
    const messages: UIMessage[] = [
      { id: '1', parts: [{ text: 'old', type: 'text' }], role: 'assistant' },
      { id: '2', parts: [{ text: 'new', type: 'text' }], role: 'user' },
    ]

    expect(requestBody('c', messages, location)).toEqual({ chatId: 'c', location, message: 'new' })
  })

  test('sends only the decisions, never the calls', () => {
    const part = { approval: { approved: true, id: 'a1' }, input: { to: 'x' }, state: 'approval-responded', toolCallId: 't', type: 'tool-send' }
    const messages = [{ id: '1', parts: [part], role: 'assistant' }] as unknown as UIMessage[]

    expect(requestBody('c', messages, location)).toEqual({ approvals: [{ approvalId: 'a1', approved: true }], chatId: 'c', location })
  })
})
