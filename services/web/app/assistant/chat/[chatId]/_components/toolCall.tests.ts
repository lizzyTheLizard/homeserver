import { describe, expect, test } from 'vitest'
import type { UIMessage } from 'ai'
import { namesById, toolCallProps } from './toolCall'

const approval = {
  approval: { id: 'a1' },
  input: { chatId: 'c1', message: 'hi' },
  state: 'approval-requested',
  toolCallId: 't1',
  type: 'tool-send_whatsapp_message',
} as const

describe('toolCallProps', () => {
  test('shows the values of a call waiting for approval, with names known from earlier results', () => {
    const messages = [
      { id: 'm', parts: [{ input: {}, output: [{ chat: { id: 'c1', name: 'Family' } }], state: 'output-available', toolCallId: 't0', type: 'tool-x' }] },
    ] as unknown as UIMessage[]

    expect(toolCallProps(approval, namesById(messages))).toEqual({
      error: undefined,
      state: 'approval',
      title: 'Send WhatsApp message',
      values: [
        { label: 'Chat id', value: 'Family (c1)' },
        { label: 'Message', value: 'hi' },
      ],
    })
  })

  test('shows the reason of a failed call', () => {
    const failed = { errorText: 'not connected', input: {}, state: 'output-error', toolCallId: 't', type: 'tool-list_calendars' } as const

    expect(toolCallProps(failed, new Map())).toMatchObject({ error: 'not connected', state: 'failed', title: 'List calendars' })
  })

  test('shows a denied decision', () => {
    const denied = { ...approval, approval: { approved: false, id: 'a1' }, state: 'approval-responded' } as const

    expect(toolCallProps(denied, new Map()).state).toBe('denied')
  })
})
