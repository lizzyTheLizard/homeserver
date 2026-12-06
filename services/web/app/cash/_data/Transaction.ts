import { count, removeNull } from '@/app/shared/_external/db/access';
import type { Entity, Queryable } from '@/app/shared/_external/db/access';
import { endDate, startDate, toString } from '../_helper/Period';
import type { Period } from '../_helper/Period';
import { logger } from '@/app/shared/logger'

export interface TransactionInput {
  id: string
  project_id: string
  credit_account_id: string
  debit_account_id: string
  amount: number
  date: string
  description: string
}
export type Transaction = Entity<TransactionInput>

export async function findAllTransactions(client: Queryable, owner: string, projectId: string, period: Period): Promise<Transaction[]> {
  const result = await client.query<Transaction>(`SELECT * FROM transaction WHERE project_id = $1 AND date >= $2 AND date < $3 AND owner_email = $4`, [
    projectId,
    startDate(period),
    endDate(period),
    owner,
  ])
  logger.debug(`Found ${result.rows.length.toString()} projects for project ${projectId} in period ${toString(period)}`)
  return result.rows.map(removeNull)
}

export async function findAllTransactionsByAccount(
  client: Queryable,
  owner: string,
  projectId: string,
  accountId: string,
  period: Period,
): Promise<Transaction[]> {
  const result = await client.query<Transaction>(
    `SELECT * FROM transaction WHERE project_id = $1 AND date >= $2 AND date < $3 AND owner_email = $4 AND (credit_account_id = $5 OR debit_account_id = $5)`,
    [projectId, startDate(period), endDate(period), owner, accountId],
  )
  logger.debug(`Found ${result.rows.length.toString()} projects for project ${projectId} and account ${accountId} in period ${toString(period)}`)
  return result.rows.map(removeNull)
}

export async function findTransactionsById(client: Queryable, owner: string, id: string): Promise<Transaction | undefined> {
  const result = await client.query<Transaction>('SELECT * FROM transaction WHERE id = $1 AND owner_email = $2', [id, owner])
  if (result.rows.length === 0) logger.debug(`No transaction found with id ${id} for owner ${owner}`)
  else logger.debug(`Found transaction with id ${id} for owner ${owner}`)
  return removeNull(result.rows[0])
}

export async function findOldestTransaction(client: Queryable, owner: string, projectId: string): Promise<Transaction | undefined> {
  const result = await client.query<Transaction>(`SELECT * FROM transaction WHERE project_id = $1 AND owner_email = $2 ORDER BY date ASC LIMIT 1`, [
    projectId,
    owner,
  ])
  if (result.rows.length === 0) logger.debug(`No transactions found for project ${projectId} and owner ${owner}`)
  else logger.debug(`Found oldest transaction for project ${projectId} and owner ${owner}`)
  return removeNull(result.rows[0])
}

export async function createTransaction(client: Queryable, owner: string, transaction: TransactionInput): Promise<Transaction> {
  const result = await client.query<Transaction>(
    `INSERT INTO transaction (id, project_id, credit_account_id, debit_account_id, amount, date, description, owner_email) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      transaction.id,
      transaction.project_id,
      transaction.credit_account_id,
      transaction.debit_account_id,
      transaction.amount,
      transaction.date,
      transaction.description,
      owner,
    ],
  )
  if (!result.rows[0]) throw new Error('Failed to create transaction')
  logger.debug(`Transaction ${transaction.id} created for owner ${owner}`)
  return removeNull(result.rows[0])
}

export async function modifyTransaction(client: Queryable, owner: string, transaction: TransactionInput): Promise<Transaction> {
  const result = await client.query<Transaction>(
    'UPDATE transaction SET credit_account_id = $2, debit_account_id = $3, amount = $4, date = $5, description = $6, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND owner_email = $7 RETURNING *',
    [transaction.id, transaction.credit_account_id, transaction.debit_account_id, transaction.amount, transaction.date, transaction.description, owner],
  )
  logger.debug(`Transaction ${transaction.id} updated for owner ${owner}`)
  return removeNull(result.rows[0])
}

export async function removeTransaction(client: Queryable, ownerId: string, id: string): Promise<Transaction | undefined> {
  const result = await client.query<Transaction>(`DELETE FROM transaction WHERE id = $1 AND owner_email = $2 RETURNING *`, [id, ownerId])
  logger.debug(`Transaction ${id} deleted for owner ${ownerId}`)
  return removeNull(result.rows[0])
}

export async function findNumberOfTransactions(client: Queryable, since?: string): Promise<number> {
  if (since === undefined) return count(client, 'SELECT COUNT(*) AS count FROM transaction')

  return count(client, 'SELECT COUNT(*) AS count FROM transaction WHERE created_at > $1', [since])
}
