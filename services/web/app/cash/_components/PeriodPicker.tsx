'use client'
import { toUrlString } from '../_helper/Period';
import type { Period } from '../_helper/Period';
import { Select } from '@/app/shared/_components/form/Select'
import { Temporal } from '@js-temporal/polyfill'
import { useActionTitle } from '@/app/shared/_components/ActionTitleHelpers'

export interface PeriodPickerProps {
  period: Period
  onPeriodChange?: (period: Period) => void
  project_id?: string
}

const maxYear = Temporal.Now.plainDateISO().year
const minYear = 2020

export function PeriodPicker({ period, onPeriodChange, project_id }: PeriodPickerProps) {
  const renderInActionTitle = useActionTitle()

  function defaultOnPeriodChange(p: Period) {
    const split = window.location.pathname.split('/')
    const s = window.location.search
    const href = `/cash/${project_id ?? ''}/${toUrlString(p)}/${split.slice(4).join('/')}${s}`
    window.location.href = href
  }

  function setYear(year: string | undefined) {
    const newYear = year ? parseInt(year) : undefined
    const newMonth = year === period.year?.toString() ? period.month : undefined
    const newPeriod = { current: false, month: newMonth, year: newYear }
    if (onPeriodChange) onPeriodChange(newPeriod)
    else defaultOnPeriodChange(newPeriod)
  }

  function setMonth(month: string | undefined) {
    const newYear = period.year
    const newMonth = period.year && month ? parseInt(month) : undefined
    const newPeriod = { current: false, month: newMonth, year: newYear }
    if (onPeriodChange) onPeriodChange(newPeriod)
    else defaultOnPeriodChange(newPeriod)
  }

  const year = period.year?.toString() ?? ''
  const month = period.month?.toString().padStart(2, '0') ?? ''

  return renderInActionTitle(
    <>
      <Select
        id="year"
        onClick={e => {
          e.stopPropagation()
        }}
        label="Year"
        emptyLabel="All"
        value={year}
        onChange={e => {
          setYear(e.target.value)
        }}
      >
        {Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i).map(y => (
          <option key={y} value={y.toString()}>
            {y}
          </option>
        ))}
      </Select>

      <Select
        id="month"
        onClick={e => {
          e.stopPropagation()
        }}
        label="Month"
        emptyLabel="All"
        value={month}
        onChange={e => {
          setMonth(e.target.value)
        }}
        disabled={!period.year}
      >
        <option value="01">January</option>
        <option value="02">February</option>
        <option value="03">March</option>
        <option value="04">April</option>
        <option value="05">May</option>
        <option value="06">June</option>
        <option value="07">July</option>
        <option value="08">August</option>
        <option value="09">September</option>
        <option value="10">October</option>
        <option value="11">November</option>
        <option value="12">December</option>
      </Select>
    </>,
  )
}
