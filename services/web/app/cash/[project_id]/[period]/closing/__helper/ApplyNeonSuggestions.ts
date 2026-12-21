import type { NeonSuggestion } from './SuggestNeonAccounts'

interface Row {
  order: number
  accountId: string | undefined
  comment: string | undefined
  subject?: string
  description?: string
}

/** Fills the rows that have no account yet with the suggestions; rows that already have an account are never touched. */
export function applySuggestions<T extends Row>(rows: T[], suggestions: NeonSuggestion[]): T[] {
  return rows.map(row => {
    if (row.accountId) return row
    const suggestion = suggestions.find(s => s.order === row.order)
    if (!suggestion) return row
    return { ...row, accountId: suggestion.accountId, comment: suggestion.comment ?? row.subject ?? row.description ?? '' }
  })
}
