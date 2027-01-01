import type { Queryable } from '@/app/shared/_external/db/access'
import { findSkillsByOwner } from './Skill'
import { getSystemSkills } from './systemSkills'

export interface SkillSummary {
  name: string
  description: string
}

/** The skills offered to a user: the system skills, then the user's own unless a system skill has taken the name. */
export async function findAvailableSkills(client: Queryable, ownerEmail: string): Promise<SkillSummary[]> {
  const system = getSystemSkills()
  const names = new Set(system.map(s => s.name))
  const own = await findSkillsByOwner(client, ownerEmail)
  return [...system, ...own.filter(s => !names.has(s.name))].map(({ name, description }) => ({ description, name }))
}
