import { describe, expect, test } from 'vitest'
import type { UIMessage } from 'ai'
import { applyApprovals, closeInterruptedCalls, denyPendingApprovals, toUIMessages } from './uimessages.helpers'

describe('toUIMessages', () => {
  test('keeps the messages as they are', () => {
    const messages = [user('Hello')]

    expect(toUIMessages(messages)).toEqual(messages)
  })
})

describe('applyApprovals', () => {
  test('takes over the decisions and keeps the proposed calls', () => {
    const messages = [user('Send'), assistant(requested('1'), requested('2'))]

    const result = applyApprovals(messages, [
      { approvalId: 'a1', approved: true },
      { approvalId: 'a2', approved: false },
    ])

    expect(result?.[0]).toBe(messages[0])
    expect(result?.[1].parts).toEqual([
      { ...requested('1'), approval: { approved: true, id: 'a1' }, state: 'approval-responded' },
      { ...requested('2'), approval: { approved: false, id: 'a2' }, state: 'approval-responded' },
    ])
  })

  test.each([
    ['none', []],
    ['only some', [{ approvalId: 'a1', approved: true }]],
    [
      'an unknown one',
      [
        { approvalId: 'a1', approved: true },
        { approvalId: 'a2', approved: true },
        { approvalId: 'x', approved: true },
      ],
    ],
    [
      'one twice',
      [
        { approvalId: 'a1', approved: true },
        { approvalId: 'a1', approved: false },
        { approvalId: 'a2', approved: true },
      ],
    ],
  ])('refuses decisions that do not match the pending calls: %s', (_name, decisions) => {
    expect(applyApprovals([assistant(requested('1'), requested('2'))], decisions)).toBeUndefined()
  })

  test('refuses decisions for an empty chat or an earlier message', () => {
    const decisions = [{ approvalId: 'a1', approved: true }]

    expect(applyApprovals([], decisions)).toBeUndefined()
    expect(applyApprovals([assistant(requested('1')), user('next')], decisions)).toBeUndefined()
  })
})

describe('denyPendingApprovals', () => {
  test('denies waiting calls and those decided but not sent', () => {
    const decided = { ...requested('2'), approval: { approved: true, id: 'a2' }, state: 'approval-responded' as const }

    const result = denyPendingApprovals([assistant(requested('1'), decided, done('3'))])

    expect(result[0].parts).toMatchObject([
      { approval: { approved: false, id: 'a1' }, state: 'output-denied' },
      { approval: { approved: false, id: 'a2' }, state: 'output-denied' },
      done('3'),
    ])
  })

  test('changes nothing without a waiting call', () => {
    const approved = { ...requested('1'), approval: { approved: true, id: 'a1' }, state: 'approval-responded' as const }
    const messages = [assistant(approved)]

    expect(denyPendingApprovals(messages)).toBe(messages)
    expect(denyPendingApprovals([])).toEqual([])
  })
})

describe('closeInterruptedCalls', () => {
  test.each(['input-streaming', 'input-available', 'approval-responded'])('marks a call left in state %s as failed', state => {
    const call = { ...requested('1'), state } as UIMessage['parts'][number]

    const result = closeInterruptedCalls([assistant(call), user('next')])

    expect(result[0].parts[0]).toMatchObject({ errorText: expect.stringContaining('send') as string, input: { text: '1' }, state: 'output-error' })
  })

  test('leaves texts, finished and waiting calls alone', () => {
    const messages = [user('Hello'), assistant(done('1'), requested('2'))]

    expect(closeInterruptedCalls(messages)).toEqual(messages)
  })
})

function user(text: string) {
  return { id: text, parts: [{ text, type: 'text' as const }], role: 'user' as const }
}

function assistant(...parts: UIMessage['parts']): UIMessage {
  return { id: 'answer', parts, role: 'assistant' }
}

function requested(id: string) {
  return { approval: { id: `a${id}` }, input: { text: id }, state: 'approval-requested' as const, toolCallId: id, type: 'tool-send' as const }
}

function done(id: string) {
  return { input: {}, output: 'ok', state: 'output-available' as const, toolCallId: id, type: 'tool-send' as const }
}
