'use client'
import type { ReactNode } from 'react'
import { DataTable } from '@/app/shared/_components/table/DataTable'
import { textColumn } from '@/app/shared/_components/table/DataTableColumnBuilders'
import style from './SkillTable.module.css'

export interface SkillRow {
  id: string
  name: string
  description: string
}

export interface SkillTableProps<T extends SkillRow> {
  skills: T[]
  onSelect: (skill: T) => void
}

const columns = [textColumn('name', { header: 'Name' }), textColumn('description', { header: 'Description' })]

export function SkillTable<T extends SkillRow>({ skills, onSelect }: SkillTableProps<T>) {
  function renderMobile(skill: T): ReactNode {
    return (
      <div
        key={skill.id}
        className={style.mobileItem}
        onClick={e => {
          e.stopPropagation()
          onSelect(skill)
        }}
      >
        <div className={style.mobileTitle}>{skill.name}</div>
        <div className={style.mobileText}>{skill.description}</div>
      </div>
    )
  }

  return (
    <DataTable columns={columns} data={skills} onRowClick={onSelect} initialSortingOrder={[{ direction: 'ASC', key: 'name' }]} renderMobile={renderMobile} />
  )
}
