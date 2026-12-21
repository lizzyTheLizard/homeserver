import { describe, expect, test } from 'vitest'
import { applySuggestions } from './ApplyNeonSuggestions'

describe('applySuggestions', () => {
  const rows = [
    { accountId: undefined, comment: undefined, description: 'Coop', order: 1, subject: 'Einkauf' },
    { accountId: 'manual', comment: 'mine', order: 2 },
    { accountId: undefined, comment: undefined, description: 'Other', order: 3 },
  ]

  test('fills unassigned rows with account and suggested comment', () => {
    expect(applySuggestions(rows, [{ accountId: 'a1', comment: 'Coop Einkauf', order: 1 }])).toEqual([
      { ...rows[0], accountId: 'a1', comment: 'Coop Einkauf' },
      rows[1],
      rows[2],
    ])
  })

  test('falls back to subject, then description as comment', () => {
    const result = applySuggestions(rows, [
      { accountId: 'a1', order: 1 },
      { accountId: 'a2', order: 3 },
    ])
    expect(result.map(r => r.comment)).toEqual(['Einkauf', 'mine', 'Other'])
  })

  test('keeps manual assignments and ignores rows without suggestion', () => {
    expect(applySuggestions(rows, [{ accountId: 'a1', order: 2 }])).toEqual(rows)
  })
})
