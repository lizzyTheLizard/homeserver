import { buildPromptInput, parseSuggestions } from './SuggestNeonAccounts'
import { describe, expect, test } from 'vitest'
import type { Account } from '@/app/cash/_data/Account'
import type { NeonTransaction } from '@/app/cash/_data/Monthly'

const accounts = [
  { archived: false, id: 'a1', name: 'Groceries', project_id: 'p', type: 'Expense' },
  { archived: true, id: 'a2', name: 'Old', project_id: 'p', type: 'Expense' },
] as Account[]
const rows: NeonTransaction[] = [
  { amount: -10, date: '2024-01-01', description: 'Coop', order: 1 },
  { amount: -20, date: '2024-01-02', description: 'Unknown', order: 2 },
]

describe('buildPromptInput', () => {
  test('contains accounts without archived ones, history and rows', () => {
    const input = JSON.parse(buildPromptInput(accounts, [{ accountId: 'a1', amount: -5, comment: 'Coop', date: '2023-12-01', description: 'Coop' }], rows)) as {
      accounts: { id: string }[]
      history: unknown[]
      rows: unknown[]
    }
    expect(input.accounts.map(a => a.id)).toEqual(['a1'])
    expect(input.history).toHaveLength(1)
    expect(input.rows).toHaveLength(2)
  })
})

describe('parseSuggestions', () => {
  test('keeps high confidence suggestions of known accounts', () => {
    const answer = { suggestions: [{ accountId: 'a1', comment: ' Coop ', confidence: 'high', order: 1 }] }
    expect(parseSuggestions(JSON.stringify(answer), accounts, rows)).toEqual([{ accountId: 'a1', comment: 'Coop', order: 1 }])
  })

  test('drops low confidence, null, unknown account, unknown row and duplicates', () => {
    const answer = {
      suggestions: [
        { accountId: 'a1', confidence: 'low', order: 1 },
        { accountId: null, confidence: 'high', order: 2 },
        { accountId: 'other', confidence: 'high', order: 2 },
        { accountId: 'a1', confidence: 'high', order: 99 },
        { accountId: 'a1', confidence: 'high', order: 1 },
        { accountId: 'a1', confidence: 'high', order: 1 },
      ],
    }
    expect(parseSuggestions(JSON.stringify(answer), accounts, rows)).toEqual([{ accountId: 'a1', comment: undefined, order: 1 }])
  })

  test('throws on non JSON and on unexpected shape', () => {
    expect(() => parseSuggestions('nope', accounts, rows)).toThrow('non-JSON')
    expect(() => parseSuggestions('{"x":1}', accounts, rows)).toThrow('unexpected')
  })
})
