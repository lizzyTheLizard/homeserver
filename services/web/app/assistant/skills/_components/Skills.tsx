'use client'
import { useState } from 'react'
import { v4 as randomUUID } from 'uuid'
import { deleteSkill, saveSkill } from '../server'
import type { Skill, SkillInput } from '../../_data/Skill'
import type { SystemSkill } from '../../_data/systemSkills'
import { SkillSidebar } from './SkillSidebar'
import type { ShownSkill } from './SkillSidebar'
import { SkillTable } from './SkillTable'
import { ActionButton } from '@/app/shared/_components/ActionButton'
import { useSidebar } from '@/app/shared/_components/sidebar/SidebarContext'
import { useListState } from '@/app/shared/_helper/ListState'
import style from './Skills.module.css'

export interface SkillsProps {
  ownSkills: Skill[]
  systemSkills: SystemSkill[]
}

export function Skills({ ownSkills, systemSkills }: SkillsProps) {
  const [skills, addSkill, removeSkill] = useListState(ownSkills)
  const [sidebarId, openSidebar] = useSidebar()
  const [shown, setShown] = useState<ShownSkill | undefined>(undefined)

  function show(skill: SkillInput, readOnly: boolean, isNew = false) {
    // The key remounts the editor, which reads its document only once
    setShown(previous => ({ isNew, key: (previous?.key ?? 0) + 1, readOnly, skill, title: isNew ? 'New Skill' : skill.name }))
    openSidebar()
  }

  function change(values: Partial<SkillInput>) {
    setShown(previous => previous && { ...previous, skill: { ...previous.skill, ...values } })
  }

  return (
    <div className={style.skills}>
      <ActionButton
        onClick={() => {
          show({ content: '', description: '', id: randomUUID(), name: '' }, false, true)
        }}
      >
        Add Skill
      </ActionButton>
      <h2>Your skills</h2>
      <SkillTable
        skills={skills}
        onSelect={skill => {
          show(skill, false)
        }}
      />
      <h2>System skills</h2>
      <SkillTable
        skills={systemSkills.map(skill => ({ ...skill, id: `system:${skill.name}` }))}
        onSelect={skill => {
          show(skill, true)
        }}
      />
      <SkillSidebar
        id={sidebarId}
        shown={shown}
        onChange={change}
        onSave={async ({ content, description, id, name }) => saveSkill({ content, description, id, name })}
        onAfterSave={addSkill}
        onDelete={deleteSkill}
        onAfterDelete={removeSkill}
      />
    </div>
  )
}
