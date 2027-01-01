'use server'
import { z } from 'zod'
import { createOrModifySkill, findSkillByName, findSkillsByOwner, removeSkill } from '../_data/Skill'
import type { Skill, SkillInput } from '../_data/Skill'
import { skillSchema } from '../_data/skillSchema'
import { getSystemSkills } from '../_data/systemSkills'
import type { SystemSkill } from '../_data/systemSkills'
import { logEvent } from '@/app/shared/_data/Event'
import { nontransactional, transactional } from '@/app/shared/_external/db/access'
import { toResponse } from '@/app/shared/_helper/ActionResponse'
import type { ActionResponse } from '@/app/shared/_helper/ActionResponse'
import { invalidInput, notFound } from '@/app/shared/_helper/BackendError'
import { validateObject, validateString } from '@/app/shared/_helper/validation'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { logger } from '@/app/shared/logger'

export interface SkillsData {
  systemSkills: SystemSkill[]
  ownSkills: Skill[]
}

export async function loadSkills(): Promise<SkillsData> {
  const user = await getAuthenticatedUserSession('assistant')
  const ownSkills = await nontransactional(async c => findSkillsByOwner(c, user.email))
  return { ownSkills, systemSkills: getSystemSkills() }
}

export async function saveSkill(input: SkillInput): ActionResponse<Skill> {
  return toResponse(
    transactional(async client => {
      const user = await getAuthenticatedUserSession('assistant')
      const valid = validateObject(input, inputSchema)
      if (getSystemSkills().some(s => s.name === valid.name)) throw invalidInput(`'${valid.name}' is the name of a system skill`)
      const sameName = await findSkillByName(client, user.email, valid.name)
      if (sameName && sameName.id !== valid.id) throw invalidInput(`You already have a skill named '${valid.name}'`)
      const skill = await createOrModifySkill(client, user.email, valid)
      if (!skill) throw notFound('Skill not found')
      logger.info(`Saved skill ${skill.id} for user ${user.email}`)
      await logEvent(client, 'INFO', `Saved assistant skill ${skill.name}`)
      return skill
    }),
  )
}

export async function deleteSkill(id: string): ActionResponse<void> {
  return toResponse(
    transactional(async client => {
      const user = await getAuthenticatedUserSession('assistant')
      const skill = await removeSkill(client, user.email, validateString(id))
      if (!skill) return
      logger.info(`Deleted skill ${skill.id} for user ${user.email}`)
      await logEvent(client, 'INFO', `Deleted assistant skill ${skill.name}`)
    }),
  )
}

const inputSchema = skillSchema.extend({ id: z.uuid() })
