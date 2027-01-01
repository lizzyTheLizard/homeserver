import { beforeEach, describe, expect, test, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { deleteSkill, loadSkills, saveSkill } from './server'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

vi.mock('@/app/shared/auth/auth', () => ({ getAuthenticatedUserSession: vi.fn() }))

beforeEach(({ task }) => {
  vi.clearAllMocks()
  signIn(`${task.id}@test.com`)
})

describe('skills actions', () => {
  test('check the assistant application', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('forbidden'))

    await expect(loadSkills()).rejects.toThrow('forbidden')
    expect(await saveSkill(input())).toMatchObject({ success: false })
    expect(await deleteSkill('x')).toMatchObject({ success: false })
    expect(getAuthenticatedUserSession).toHaveBeenCalledWith('assistant')
  })

  test('list the system skills and create, change and delete own ones', async () => {
    const skill = input()

    expect(await saveSkill(skill)).toMatchObject({ data: skill, success: true })
    expect(await saveSkill({ ...skill, content: '## Changed\n\n- a' })).toMatchObject({ success: true })
    const data = await loadSkills()
    expect(data.systemSkills.map(s => s.name)).toContain('weather')
    expect(data.ownSkills).toMatchObject([{ content: '## Changed\n\n- a', name: 'packing' }])

    expect(await deleteSkill(skill.id)).toMatchObject({ success: true })
    expect((await loadSkills()).ownSkills).toEqual([])
  })

  test.each([
    ['name', ''],
    ['name', 'With Space'],
    ['name', 'double--hyphen'],
    ['name', 'a'.repeat(65)],
    ['name', 'weather'],
    ['description', '  '],
    ['description', 'two\nlines'],
    ['description', 'a'.repeat(1025)],
    ['content', '  \n'],
    ['content', 'a'.repeat(20_001)],
    ['id', 'no-uuid'],
  ])('refuse an invalid %s (%#)', async (field, value) => {
    const result = await saveSkill({ ...input(), [field]: value })

    expect(result).toMatchObject({ success: false })
    expect((await loadSkills()).ownSkills).toEqual([])
  })

  test('refuse a name the user already has', async () => {
    await saveSkill(input())

    expect(await saveSkill(input())).toEqual({ error: "You already have a skill named 'packing'", success: false })
  })

  test('neither show nor change skills of another user', async ({ task }) => {
    const skill = input()
    await saveSkill(skill)
    signIn(`${task.id}@other.com`)

    expect((await loadSkills()).ownSkills).toEqual([])
    expect(await saveSkill({ ...skill, description: 'Taken over' })).toMatchObject({ success: false })
    await deleteSkill(skill.id)

    signIn(`${task.id}@test.com`)
    expect((await loadSkills()).ownSkills).toMatchObject([{ description: 'Packing list' }])
  })
})

function signIn(email: string) {
  vi.mocked(getAuthenticatedUserSession).mockResolvedValue({ applications: ['assistant'], email, name: 'A' })
}

function input() {
  return { content: '# Pack\n\n- socks', description: 'Packing list', id: randomUUID(), name: 'packing' }
}
