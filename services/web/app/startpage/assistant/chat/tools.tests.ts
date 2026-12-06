import { describe, expect, test, vi } from 'vitest'
import { SKILLS_DIR } from '../_tools/skills-tools'
import { getTools } from './tools'
import { join } from 'node:path'
import { readdirSync } from 'node:fs'

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))

const user = { applications: ['startpage'], email: 'a@test.com', name: 'A' }

describe('getTools', () => {
  test('registers a skill tool for every skill directory', async () => {
    const tools = await getTools(user)
    const skills = readdirSync(SKILLS_DIR, { withFileTypes: true }).filter(d => d.isDirectory())
    expect(skills.length).toBeGreaterThan(0)
    expect(Object.keys(tools).filter(n => n.startsWith('load_skill_'))).toHaveLength(skills.length)
  })

  test('registers every tools file', async () => {
    const files = readdirSync(join(import.meta.dirname, '..', '_tools')).filter(f => f.endsWith('-tools.ts'))
    const registry = (await import('node:fs')).readFileSync(join(import.meta.dirname, 'tools.ts'), 'utf-8')
    for (const file of files) expect(registry).toContain(`../_tools/${file.replace(/\.ts$/, '')}`)
  })
})
