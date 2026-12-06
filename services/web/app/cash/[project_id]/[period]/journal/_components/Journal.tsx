'use client'
import { lastDay, startDate, toUrlString, todayOrInPeriod } from '@/app/cash/_helper/Period';
import type { Period } from '@/app/cash/_helper/Period';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Transaction, TransactionInput } from '@/app/cash/_data/Transaction'
import { accountColumn, currencyColumn } from '@/app/cash/_helper/CashColumns'
import { dateColumn, textColumn } from '@/app/shared/_components/table/DataTableColumnBuilders'
import { deleteTransaction, saveTransaction } from '../server'
import type { Account } from '@/app/cash/_data/Account'
import { AccountBadge } from '@/app/cash/_components/AccountBadge'
import { ActionButton } from '@/app/shared/_components/ActionButton'
import { Currency } from '@/app/shared/_components/Currency'
import { DataTable } from '@/app/shared/_components/table/DataTable'
import { DateTime } from '@/app/shared/_components/DateTime'
import { Input } from '@/app/shared/_components/form/Input'
import { PeriodPicker } from '@/app/cash/_components/PeriodPicker'
import { Select } from '@/app/shared/_components/form/Select'
import { Sidebar } from '@/app/shared/_components/sidebar/Sidebar'
import { Textarea } from '@/app/shared/_components/form/Textarea'
import { v4 as randomUUID } from 'uuid'
import style from './Journal.module.css'
import { useListState } from '@/app/shared/_helper/ListState'
import { useSidebar } from '@/app/shared/_components/sidebar/SidebarContext'

export interface JournalProps {
  accounts: Account[]
  transactions: Transaction[]
  project_id: string
  period: Period
}

export function Journal({ accounts, transactions: transactionsIn, project_id, period }: JournalProps) {
  const [transactions, addTransaction, removeTransaction] = useListState(transactionsIn)
  const [title, setTitle] = useState<string>('New Transaction')
  const [sidebarId, openSidebar] = useSidebar()
  const [current, setCurrent] = useState(getInitialInput(period, project_id))
  const [noDelete, setNoDelete] = useState(false)

  const creditAccounts = useMemo(
    () =>
      Array.from(new Set(transactions.map(t => t.credit_account_id)))
        .map(accountId => accounts.find(a => a.id === accountId))
        .filter((a): a is Account => a !== undefined)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [transactions, accounts],
  )

  const debitAccounts = useMemo(
    () =>
      Array.from(new Set(transactions.map(t => t.debit_account_id)))
        .map(accountId => accounts.find(a => a.id === accountId))
        .filter((a): a is Account => a !== undefined)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [transactions, accounts],
  )

  const columns = [
    accountColumn('credit_account_id', creditAccounts, period, { className: style.account, header: 'Credit Account' }),
    accountColumn('debit_account_id', debitAccounts, period, { className: style.account, header: 'Debit Account' }),
    currencyColumn('amount', { className: style.amount, header: 'Amount' }),
    dateColumn('date', { className: style.date, header: 'Date' }),
    textColumn('description', { header: 'Description', style: { overflow: 'hidden', whiteSpace: 'pre-wrap' } }),
  ]

  function showTransaction(transaction?: Transaction) {
    setCurrent(transaction ? { ...transaction, amount: transaction.amount.toString() } : getInitialInput(period, project_id))
    setTitle(transaction ? `Edit Transaction` : 'New Transaction')
    setNoDelete(!transaction)
    openSidebar()
  }

  function renderMobile(item: Transaction): ReactNode {
    const creditAccount = accounts.find(a => a.id === item.credit_account_id)
    const debitAccount = accounts.find(a => a.id === item.debit_account_id)
    return (
      <div
        key={item.id}
        className={style.mobileItem}
        onClick={() => {
          showTransaction(item)
        }}
      >
        <div className={style.mobileRow}>
          <span className={style.mobileDesc}>{item.description}</span>
          <Currency amount={item.amount} />
        </div>
        <div className={style.mobileMeta}>
          <span className={style.mobileAccounts}>
            {creditAccount && (
              <AccountBadge
                type={creditAccount.type}
                name={creditAccount.name}
                link={`/cash/${creditAccount.project_id}/${toUrlString(period)}/journal?accountId=${creditAccount.id}`}
              />
            )}
            <span className={style.mobileArrow}>→</span>
            {debitAccount && (
              <AccountBadge
                type={debitAccount.type}
                name={debitAccount.name}
                link={`/cash/${debitAccount.project_id}/${toUrlString(period)}/journal?accountId=${debitAccount.id}`}
              />
            )}
          </span>
          <span>
            <DateTime date={item.date} />
          </span>
        </div>
      </div>
    )
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={transactions}
        initialSortingOrder={[{ direction: 'DESC', key: 'date' }]}
        searchLabel="Search transactions…"
        onRowClick={transaction => {
          showTransaction(transaction)
        }}
        renderMobile={renderMobile}
      />
      <PeriodPicker period={period} project_id={project_id} />
      <ActionButton
        onClick={e => {
          showTransaction()
          e.stopPropagation()
        }}
      >
        Add Transaction
      </ActionButton>
      <Sidebar
        id={sidebarId}
        title={title}
        type="Transaction"
        onSave={async () => saveTransaction({ ...current, amount: parseFloat(current.amount) })}
        onAfterSave={addTransaction}
        onDelete={async () => deleteTransaction(current.id)}
        noDelete={noDelete}
        onAfterDelete={() => {
          removeTransaction(current.id)
        }}
      >
        <Input
          type="date"
          label="Date"
          min={startDate(period)}
          max={lastDay(period)}
          value={current.date}
          onChange={e => {
            setCurrent({ ...current, date: e.target.value })
          }}
        />
        <Select
          label="Credit Account"
          value={current.credit_account_id}
          onChange={e => {
            setCurrent({ ...current, credit_account_id: e.target.value })
          }}
        >
          {accounts
            .filter(a => !a.archived)
            .map(account => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
        </Select>
        <Select
          label="Debit Account"
          value={current.debit_account_id}
          onChange={e => {
            setCurrent({ ...current, debit_account_id: e.target.value })
          }}
        >
          {accounts
            .filter(a => !a.archived)
            .map(account => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
        </Select>
        <Input
          type="currency"
          label="Amount"
          value={current.amount}
          onChange={e => {
            setCurrent({ ...current, amount: e.target.value })
          }}
        />
        <Textarea
          style={{ flexGrow: 1 }}
          label="Description"
          value={current.description}
          onChange={e => {
            setCurrent({ ...current, description: e.target.value })
          }}
        />
      </Sidebar>
    </>
  )
}

function getInitialInput(period: Period, project_id: string): Omit<TransactionInput, 'amount'> & { amount: string } {
  return {
    amount: '0',
    credit_account_id: '',
    date: todayOrInPeriod(period),
    debit_account_id: '',
    description: '',
    id: randomUUID(),
    project_id,
  }
}
