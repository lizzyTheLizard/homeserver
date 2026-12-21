import type { Queryable } from '@/app/shared/_external/db/access'
import type { MonthlyPeriod } from '../_helper/MonthlyPeriod'
import { toString } from '../_helper/Period'
import type { Monthly } from './Monthly'
import { logger } from '@/app/shared/logger'

// A `NeonHistoryRow` is NOT an entry of its own in the database, there is no neon history table. It is a derived read model that is assembled from
// Two tables:
// - `monthly`: its `neon_transactions` JSON column holds the imported Neon rows (date, amount, description, subject). A row that the user assigned
//   To an account carries the `transaction_id` of the booking that was created for it.
// - `transaction`: the booking behind that `transaction_id`. It holds the two accounts of the booking and the comment the user entered.
//
// How the two are joined (see `findNeonHistory`):
// 1. Load the last finished `monthly` rows of the project before the given period and collect all `transaction_id`s of their Neon rows.
// 2. Load the matching `transaction` rows with one query and index them by id.
// 3. For every Neon row with a booking, the assigned account is the side of the booking that is not the Neon account (credit or debit account,
//    Depending on the sign of the amount), and the comment is the booking's description. Rows without a booking (not assigned) are skipped.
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
