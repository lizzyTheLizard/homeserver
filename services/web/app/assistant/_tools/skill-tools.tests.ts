import { describe, expect, test } from 'vitest'
import { randomUUID } from 'node:crypto'
import createSkillTools from './skill-tools'
import { createOrModifySkill } from '../_data/Skill'
import { nontransactional } from '@/app/shared/_external/db/access'

describe('load_skill', () => {
  test('returns a system skill', async ({ task }) => {
    await expect(load(task.id, 'calendar')).resolves.toContain('list_calendar_events')
  })

  test('returns an own skill', async ({ task }) => {
    await createSkill(task.id, 'packing', 'Pack socks')

    await expect(load(task.id, 'packing')).resolves.toBe('Pack socks')
  })

  test('prefers the system skill over an own one of the same name', async ({ task }) => {
    await createSkill(task.id, 'calendar', 'Mine')

    await expect(load(task.id, 'calendar')).resolves.not.toBe('Mine')
  })

  test('fails for a foreign or unknown skill', async ({ task }) => {
    await createSkill(`${task.id}-other`, 'secret', 'Secret')

    await expect(load(task.id, 'secret')).rejects.toThrow('There is no skill named secret')
    await expect(load(task.id, 'unknown')).rejects.toThrow('unknown')
  })
})

async function createSkill(owner: string, name: string, content: string) {
  await nontransactional(async c => createOrModifySkill(c, owner, { content, description: 'd', id: randomUUID(), name }))
}

async function load(email: string, name: string): Promise<unknown> {
  const tools = createSkillTools({ applications: ['assistant'], email, name: 'A' })
  // oxlint-disable-next-line typescript/no-non-null-assertion
  return tools.load_skill.execute!({ name }, { context: {}, messages: [], toolCallId: '1' }) as Promise<unknown>
}
