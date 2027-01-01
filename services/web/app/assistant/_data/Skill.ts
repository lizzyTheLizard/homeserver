import { removeNull } from '@/app/shared/_external/db/access'
import type { Entity, Queryable } from '@/app/shared/_external/db/access'
import { z } from 'zod'

export interface SkillInput {
  id: string
  name: string
  description: string
  content: string
}

export type Skill = Entity<SkillInput>

/** What the chat is told about a skill before loading it. */
export type SkillSummary = Pick<SkillInput, 'name' | 'description'>

/** The rules every skill follows, whether it is defined in code or by a user. */
export const skillSchema = z.object({
  content: z
    .string()
    .max(20_000, 'at most 20000 characters')
    .refine(value => value.trim().length > 0, 'must not be empty'),
  description: z
    .string()
    .trim()
    .min(1, 'must not be empty')
    .max(1024, 'at most 1024 characters')
    .refine(value => !/[\r\n]/.test(value), 'must be a single line'),
  name: z
    .string()
    .max(64, 'at most 64 characters')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'only lowercase letters, digits and single hyphens'),
})

export async function findSkillsByOwner(client: Queryable, ownerEmail: string): Promise<Skill[]> {
  const result = await client.query<Skill>('SELECT * FROM assistant_skill WHERE owner_email = $1 ORDER BY name', [ownerEmail])
  return result.rows.map(removeNull)
}

export async function findSkillByName(client: Queryable, ownerEmail: string, name: string): Promise<Skill | undefined> {
  const result = await client.query<Skill>('SELECT * FROM assistant_skill WHERE owner_email = $1 AND name = $2', [ownerEmail, name])
  return removeNull(result.rows[0])
}

/** Creates or changes a skill. Returns undefined when the id belongs to somebody else. */
export async function createOrModifySkill(client: Queryable, ownerEmail: string, input: SkillInput): Promise<Skill | undefined> {
  const query = `INSERT INTO assistant_skill (id, owner_email, name, description, content) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (id) DO UPDATE SET name = $3, description = $4, content = $5, updated_at = NOW() WHERE assistant_skill.owner_email = $2
    RETURNING *`
  const result = await client.query<Skill>(query, [input.id, ownerEmail, input.name, input.description, input.content])
  return removeNull(result.rows[0])
}

export async function removeSkill(client: Queryable, ownerEmail: string, id: string): Promise<Skill | undefined> {
  const result = await client.query<Skill>('DELETE FROM assistant_skill WHERE id = $1 AND owner_email = $2 RETURNING *', [id, ownerEmail])
  return removeNull(result.rows[0])
}
