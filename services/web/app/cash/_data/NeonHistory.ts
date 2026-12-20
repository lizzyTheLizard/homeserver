import type { Queryable } from '@/app/shared/_external/db/access'
import type { MonthlyPeriod } from '../_helper/MonthlyPeriod'
import { toString } from '../_helper/Period'
import type { Monthly } from './Monthly'
import { logger } from '@/app/shared/logger'

export interface NeonHistoryRow {
  date: string
  amount: number
  description?: string
  subject?: string
  accountId: string
  comment: string
}

const MAX_MONTHS = 6
const MAX_ROWS = 300

interface HistoryMonthlyRow {
  neon_account_id: string
  neon_transactions: Monthly['neon_transactions']
}

interface HistoryTransactionRow {
  id: string
  credit_account_id: string
  debit_account_id: string
  description: string
}

/** Assignments of the last finished monthly closings before the given period, newest first. */
export async function findNeonHistory(client: Queryable, owner: string, projectId: string, period: MonthlyPeriod): Promise<NeonHistoryRow[]> {
  const monthlies = await client.query<HistoryMonthlyRow>(
    `SELECT neon_account_id, neon_transactions FROM monthly WHERE project_id = $1 AND owner_email = $2 AND state = 'FINISHED' AND period < $3 ORDER BY period DESC LIMIT $4`,
    [projectId, owner, toString(period), MAX_MONTHS],
  )
  const ids = monthlies.rows.flatMap(m => m.neon_transactions.map(t => t.transaction_id).filter(id => id !== undefined))
  if (ids.length === 0) return []
  const transactions = await client.query<HistoryTransactionRow>(
    'SELECT id, credit_account_id, debit_account_id, description FROM transaction WHERE id = ANY($1) AND owner_email = $2',
    [ids, owner],
  )
  const byId = new Map(transactions.rows.map(t => [t.id, t]))
  const result: NeonHistoryRow[] = []
  for (const monthly of monthlies.rows) {
    for (const row of monthly.neon_transactions) {
      const transaction = row.transaction_id ? byId.get(row.transaction_id) : undefined
      if (!transaction) continue
      const accountId = transaction.credit_account_id === monthly.neon_account_id ? transaction.debit_account_id : transaction.credit_account_id
      result.push({ accountId, amount: row.amount, comment: transaction.description, date: row.date, description: row.description, subject: row.subject })
    }
  }
  logger.debug(`Found ${result.length.toString()} neon history rows for project ${projectId} before ${toString(period)}`)
  return result.slice(0, MAX_ROWS)
}
