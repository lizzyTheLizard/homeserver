import { CONVERSATION_TTL_MS, createConversation, findConversation } from './conversations'
import { beforeEach, describe, expect, test, vi } from 'vitest'

vi.mock('./assistant', () => ({ createAssistantInstance: vi.fn(() => ({ init: vi.fn(), off: vi.fn(), on: vi.fn(), send: vi.fn() })) }))

const user = { applications: ['startpage'], email: 'a@test.com', name: 'A' }
const other = { applications: ['startpage'], email: 'b@test.com', name: 'B' }

beforeEach(() => {
  globalThis.assistantConversations = undefined
})

describe('conversations', () => {
  test('a created conversation is found by its owner', () => {
    const conversation = createConversation(user, 0)
    expect(findConversation(conversation.uuid, user, 1)).toBe(conversation)
  })

  test('another user does not find it', () => {
    const conversation = createConversation(user, 0)
    expect(findConversation(conversation.uuid, other, 1)).toBeUndefined()
  })

  test('an idle conversation expires', () => {
    const conversation = createConversation(user, 0)
    expect(findConversation(conversation.uuid, user, CONVERSATION_TTL_MS + 1)).toBeUndefined()
  })

  test('a request renews the lifetime', () => {
    const conversation = createConversation(user, 0)
    findConversation(conversation.uuid, user, CONVERSATION_TTL_MS - 1)
    expect(findConversation(conversation.uuid, user, CONVERSATION_TTL_MS * 1.5)).toBe(conversation)
  })

  test('an unknown identifier is not found', () => {
    expect(findConversation('nope', user)).toBeUndefined()
  })
})
