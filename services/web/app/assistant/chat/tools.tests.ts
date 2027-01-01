import { describe, expect, test } from 'vitest'
import { CHANGING_TOOLS, READING_TOOLS, createChatTools, toolApproval } from './tools'

const user = { applications: ['assistant'], email: 'a@test.com', name: 'A' }

describe('chat tools', () => {
  test('every tool is classified as reading or changing', () => {
    expect([...READING_TOOLS, ...CHANGING_TOOLS].sort()).toEqual(Object.keys(createChatTools(user)).sort())
  })

  test('exactly the changing tools need approval', () => {
    expect(Object.keys(toolApproval).sort()).toEqual([...CHANGING_TOOLS].sort())
  })
})
