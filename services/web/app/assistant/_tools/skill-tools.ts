import { tool } from 'ai'
import type { ToolSet } from 'ai'
import { z } from 'zod/v4'
import { findSkillByName } from '../_data/Skill'
import { getSystemSkills } from '../_data/systemSkills'
import { nontransactional } from '@/app/shared/_external/db/access'
import type { UserSession } from '@/app/shared/auth/session'

export default function getTools(user: UserSession): ToolSet {
  return {
    load_skill: tool({
      description: 'Load the instructions of one of the available skills by its name.',
      execute: async ({ name }) => loadSkill(user.email, name),
      // A plain string: a stored chat must stay valid after a skill is deleted
      inputSchema: z.object({ name: z.string().describe('Name of the skill') }),
    }),
  }
}

async function loadSkill(ownerEmail: string, name: string): Promise<string> {
  const skill = getSystemSkills().find(s => s.name === name) ?? (await nontransactional(async c => findSkillByName(c, ownerEmail, name)))
  if (!skill) throw new Error(`There is no skill named ${name}`)
  return skill.content
}
