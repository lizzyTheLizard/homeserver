'use client'
import type { Monthly, NeonTransaction } from '@/app/cash/_data/Monthly'
import { addNeonTransactions, suggestNeonAccounts } from '../server'
import type { NeonTransactionInput } from '../server'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { dateColumn, textColumn } from '@/app/shared/_components/table/DataTableColumnBuilders'
import type { Account } from '@/app/cash/_data/Account'
import { ActionButton } from '@/app/shared/_components/ActionButton'
import { DataTable } from '@/app/shared/_components/table/DataTable'
import { Input } from '@/app/shared/_components/form/Input'
import { LoadingSpinner } from '@/app/shared/_components/LoadingSpinner'
import type { MonthlyPeriod } from '@/app/cash/_helper/MonthlyPeriod'
import { Select } from '@/app/shared/_components/form/Select'
import { currencyColumn } from '@/app/cash/_helper/CashColumns'
import style from './MonthlyNeon.module.css'
import { useListState } from '@/app/shared/_helper/ListState'
import { applySuggestions } from '../__helper/ApplyNeonSuggestions'
import { useRouter } from 'next/navigation'

export interface MonthlyNeonProps {
  project_id: string
  period: MonthlyPeriod
  accounts: Account[]
  monthly: Monthly
}

export function MonthlyNeon({ monthly, period, accounts, project_id }: MonthlyNeonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [transactions, addTransaction, , modifyTransactions] = useListState(monthly.neon_transactions.map(toNeonTransactionInEdit))
  const [suggesting, setSuggesting] = useState(true)
  const [suggestError, setSuggestError] = useState<string | undefined>(undefined)
  const suggestionsRequested = useRef(false)
  const router = useRouter()
  const valid = transactions.every(t => t.accountId === undefined || t.comment !== undefined)

  function accountCell(value: string, id: string): ReactNode {
    const obj = transactions.find(t => t.id === id)
    if (!obj) throw new Error(`Could not find transaction for id ${id}`)
    return (
      <Select
        className="accountInput"
        small
        value={value}
        onChange={e => {
          setAccount(obj, e.target.value)
        }}
      >
        {accounts.map(a => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </Select>
    )
  }

  function commentCell(value: string | undefined, id: string): ReactNode {
    const obj = transactions.find(t => t.id === id)
    if (!obj) throw new Error(`Could not find transaction for id ${id}`)
    return (
      <Input
        small
        required
        disabled={obj.accountId === undefined}
        value={value ?? ''}
        onChange={e => {
          addTransaction({ ...obj, comment: e.target.value })
        }}
      />
    )
  }

  function setAccount(obj: NeonTransactionInEdit, value: string) {
    const accountId = value === '' ? undefined : value
    const comment = accountId === undefined ? undefined : obj.accountId ? obj.comment : (obj.subject ?? obj.description ?? '')
    addTransaction({ ...obj, accountId, comment })
  }

  function onSave() {
    const t = transactions.map(toNeonTransactionInput).filter(item => item !== undefined)
    setLoading(true)
    setError(undefined)
    addNeonTransactions(project_id, period, t)
      .then(r => {
        if (r.success) router.refresh()
        else setError(`Failed to add neon transactions: ${r.error}`)
        setLoading(false)
      })
      .catch((e: unknown) => {
        console.error('Failed to add neon transactions', e)
        setError('Failed to add neon transactions')
        setLoading(false)
      })
  }

  const columns = [
    dateColumn('date', { header: 'Date', style: { width: '7rem' } }),
    textColumn('description', { header: 'Description' }),
    textColumn('subject', { header: 'Subject' }),
    currencyColumn('amount', { header: 'Amount', style: { width: '8rem' } }),
    textColumn('accountId', { cell: accountCell, header: 'Account' }),
    textColumn('comment', { cell: commentCell, header: 'Comment' }),
  ]

  const notAssigned = useMemo(() => {
    const total = transactions.filter(t => !t.accountId).reduce((acc, t) => acc + t.amount, 0)
    // TODO: Use BigInt or similar to avoid precision issues in general, this is just a quick fix to avoid displaying a long number with many decimals when the total is very close to zero
    const rounded = Math.round(100 * total) / 100
    return rounded
  }, [transactions])

  useEffect(() => {
    if (suggestionsRequested.current) return
    suggestionsRequested.current = true
    suggestNeonAccounts(project_id, period)
      .then(r => {
        if (r.success) modifyTransactions(rows => applySuggestions(rows, r.data))
        else setSuggestError(`Could not suggest accounts: ${r.error}`)
        setSuggesting(false)
      })
      .catch((e: unknown) => {
        console.error('Failed to suggest accounts', e)
        setSuggestError('Could not suggest accounts')
        setSuggesting(false)
      })
  }, [project_id, period, modifyTransactions])

  useEffect(() => {
    const firstSelect = document.getElementsByClassName('accountInput')[0]
    if (firstSelect instanceof HTMLSelectElement) firstSelect.focus()
  }, [])

  return (
    <>
      <ActionButton
        disabled={loading || !valid}
        onClick={() => {
          onSave()
        }}
      >
        Save
      </ActionButton>
      {error && <div className="error">{error}</div>}
      {loading && <LoadingSpinner />}
      {suggesting && (
        <div className={style.suggesting} role="status" aria-live="polite">
          <div className={style.suggestingSpinner} aria-hidden="true" />
          <span>AI is suggesting accounts…</span>
        </div>
      )}
      {suggestError && <div className="error">{suggestError}</div>}
      <Input disabled label="Not assigned total" type="currency" value={notAssigned.toString()} style={{ marginBottom: 'var(--gap-small)' }} />
      <DataTable columns={columns} data={transactions} initialSortingOrder={[{ direction: 'DESC', key: 'amount' }]} />
    </>
  )
}

interface NeonTransactionInEdit extends NeonTransaction {
  id: string
  accountId: string | undefined
  comment: string | undefined
}

function toNeonTransactionInEdit(transaction: NeonTransaction): NeonTransactionInEdit {
  return {
    ...transaction,
    accountId: undefined,
    comment: undefined,
    id: transaction.order.toString(),
  }
}

function toNeonTransactionInput(transaction: NeonTransactionInEdit): NeonTransactionInput | undefined {
  if (!transaction.accountId || !transaction.comment) return undefined
  return {
    accountId: transaction.accountId,
    description: transaction.comment,
    order: transaction.order,
  }
}
