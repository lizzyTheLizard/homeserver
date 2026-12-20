import type { NeonSuggestion } from './SuggestNeonAccounts'

interface Row {
  order: number
  accountId: string | undefined
  comment: string | undefined
  subject?: string
  description?: string
}

/** Returns the rows changed by the suggestions; rows that already have an account are never touched. */
export function applySuggestions<T extends Row>(rows: T[], suggestions: NeonSuggestion[]): T[] {
  const result: T[] = []
  for (const row of rows) {
    if (row.accountId) continue
    const suggestion = suggestions.find(s => s.order === row.order)
    if (!suggestion) continue
    result.push({ ...row, accountId: suggestion.accountId, comment: suggestion.comment ?? row.subject ?? row.description ?? '' })
  }
  return result
}
