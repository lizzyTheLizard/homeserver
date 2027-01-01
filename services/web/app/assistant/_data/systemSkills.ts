import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { skillSchema } from './skillSchema'

export const SYSTEM_SKILLS_DIR = join(process.cwd(), 'app', 'assistant', '_skills')

export interface SystemSkill {
  name: string
  description: string
  content: string
}

let cache: SystemSkill[] | undefined

/** The skills defined in code, one Markdown file each. */
export function getSystemSkills(): SystemSkill[] {
  cache ??= readdirSync(SYSTEM_SKILLS_DIR)
    .filter(file => file.endsWith('.md'))
    .sort()
    .map(file => parseSkillFile(file, readFileSync(join(SYSTEM_SKILLS_DIR, file), 'utf-8')))
  return cache
}

export function parseSkillFile(fileName: string, text: string): SystemSkill {
  const match = /^---\r?\n(?<frontmatter>[\s\S]*?)\r?\n---\r?\n(?<content>[\s\S]*)$/.exec(text)
  if (!match?.groups) throw new Error(`Skill file ${fileName} has no frontmatter`)
  const fields = Object.fromEntries(
    match.groups.frontmatter.split(/\r?\n/).map(line => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
  )
  const parsed = skillSchema.safeParse({ ...fields, content: match.groups.content.trim() })
  if (!parsed.success) throw new Error(`Skill file ${fileName} is invalid: ${parsed.error.issues[0].path.join('.')} ${parsed.error.issues[0].message}`)
  if (fileName !== `${parsed.data.name}.md`) throw new Error(`Skill file ${fileName} must be named ${parsed.data.name}.md`)
  return parsed.data
}
