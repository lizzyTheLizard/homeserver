import { describe, expect, test, vi } from 'vitest'
import { getSystemSkills, parseSkillFile } from './systemSkills'
import { createChatTools } from '../chat/tools'

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))

describe('system skills', () => {
  test('all files are valid and have unique names', () => {
    const names = getSystemSkills().map(s => s.name)

    expect(names).toEqual(['calendar', 'email', 'todo', 'weather', 'whatsapp'])
  })

  test('only name tools the chat has', () => {
    const tools = Object.keys(createChatTools({ applications: ['assistant'], email: 'a@test.com', name: 'A' }))
    const used = getSystemSkills().flatMap(s => [...s.content.matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map(m => m[1]))

    expect(used.length).toBeGreaterThan(0)
    expect(used.filter(name => !tools.includes(name))).toEqual([])
  })

  test('a malformed file is refused', () => {
    expect(() => parseSkillFile('a.md', '# No frontmatter')).toThrow('no frontmatter')
    expect(() => parseSkillFile('a.md', '---\nname: a\n---\nText')).toThrow('description')
    expect(() => parseSkillFile('a.md', '---\nname: b\ndescription: B\n---\nText')).toThrow('must be named b.md')
  })
})
