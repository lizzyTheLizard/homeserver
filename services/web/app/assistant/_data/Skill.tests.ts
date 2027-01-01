import { describe, expect, test } from 'vitest'
import { randomUUID } from 'node:crypto'
import { nontransactional } from '@/app/shared/_external/db/access'
import { createOrModifySkill, findSkillByName, findSkillsByOwner, removeSkill } from './Skill'

describe('skills', () => {
  test('are created, changed, found by name and removed', async ({ task }) => {
    const skill = input()
    await nontransactional(async c => createOrModifySkill(c, task.id, skill))
    await nontransactional(async c => createOrModifySkill(c, task.id, { ...skill, description: 'Changed' }))

    expect(await nontransactional(async c => findSkillByName(c, task.id, 'do-it'))).toMatchObject({ ...skill, description: 'Changed' })
    expect(await nontransactional(async c => findSkillsByOwner(c, task.id))).toHaveLength(1)
    await nontransactional(async c => removeSkill(c, task.id, skill.id))
    expect(await nontransactional(async c => findSkillsByOwner(c, task.id))).toEqual([])
  })

  test('are isolated by owner', async ({ task }) => {
    const skill = input()
    await nontransactional(async c => createOrModifySkill(c, task.id, skill))
    const other = `${task.id}-other`

    expect(await nontransactional(async c => findSkillsByOwner(c, other))).toEqual([])
    expect(await nontransactional(async c => findSkillByName(c, other, 'do-it'))).toBeUndefined()
    expect(await nontransactional(async c => createOrModifySkill(c, other, { ...skill, description: 'Taken over' }))).toBeUndefined()
    expect(await nontransactional(async c => removeSkill(c, other, skill.id))).toBeUndefined()
    expect(await nontransactional(async c => findSkillByName(c, task.id, 'do-it'))).toMatchObject({ description: 'Does it' })
  })

  test('have a name that is unique per owner', async ({ task }) => {
    await nontransactional(async c => createOrModifySkill(c, task.id, input()))

    await expect(nontransactional(async c => createOrModifySkill(c, task.id, input()))).rejects.toThrow()
    await expect(nontransactional(async c => createOrModifySkill(c, `${task.id}-other`, input()))).resolves.toBeDefined()
  })
})

function input() {
  return { content: '# Do it', description: 'Does it', id: randomUUID(), name: 'do-it' }
}
