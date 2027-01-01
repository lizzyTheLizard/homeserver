'use client'
import type { SkillInput } from '../../_data/Skill'
import { LazyMarkdownEditor } from '@/app/shared/_components/LazyMarkdownEditor'
import { Input } from '@/app/shared/_components/form/Input'
import { Sidebar } from '@/app/shared/_components/sidebar/Sidebar'
import type { ActionResponse } from '@/app/shared/_helper/ActionResponse'

export interface ShownSkill {
  skill: SkillInput
  /** A system skill */
  readOnly: boolean
  isNew: boolean
  title: string
  /** Changes whenever another document is shown */
  key: number
}

export interface SkillSidebarProps<T> {
  id: string
  shown?: ShownSkill
  onChange: (values: Partial<SkillInput>) => void
  onSave: (skill: SkillInput) => ActionResponse<T>
  onAfterSave: (saved: T) => void
  onDelete: (id: string) => ActionResponse<void>
  onAfterDelete: (id: string) => void
}

export function SkillSidebar<T>({ id, shown, onChange, onSave, onAfterSave, onDelete, onAfterDelete }: SkillSidebarProps<T>) {
  const own = shown?.readOnly === false
  return (
    <Sidebar
      id={id}
      title={shown?.title ?? 'Skill'}
      type={shown?.readOnly ? 'System skill' : 'Skill'}
      noDelete={shown?.isNew}
      onSave={own ? async () => onSave(shown.skill) : undefined}
      onAfterSave={onAfterSave}
      onDelete={own ? async () => onDelete(shown.skill.id) : undefined}
      onAfterDelete={() => {
        if (shown) onAfterDelete(shown.skill.id)
      }}
    >
      {shown && (
        <>
          <Input
            type="text"
            label="Name"
            value={shown.skill.name}
            readOnly={shown.readOnly}
            onChange={e => {
              onChange({ name: e.target.value })
            }}
          />
          <Input
            type="text"
            label="Description"
            value={shown.skill.description}
            readOnly={shown.readOnly}
            onChange={e => {
              onChange({ description: e.target.value })
            }}
          />
          <LazyMarkdownEditor
            key={shown.key}
            markdown={shown.skill.content}
            readOnly={shown.readOnly}
            onChange={content => {
              onChange({ content })
            }}
          />
        </>
      )}
    </Sidebar>
  )
}
