export const WEB_GROUP = 'web'
export const ADMIN_GROUP = 'web_admin'
export const ASSISTANT_GROUP = 'web_assistant'

export class AccessNotAllowedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AccessNotAllowedError'
  }
}

export interface ClaimUser {
  email: string
  name: string
  admin: boolean
  assistant: boolean
}

/** True when the ID token alone is not enough and the userinfo endpoint has to be asked. */
export function claimsIncomplete(claims: Record<string, unknown>): boolean {
  return typeof claims.email !== 'string' || !claims.email || !Array.isArray(claims.groups)
}

/**
 * Reads the signed-in user from OIDC claims. Refuses access without an e-mail claim or
 * membership in the group `web`; the group is granted manually in VoidAuth.
 */
export function userFromClaims(claims: Record<string, unknown>): ClaimUser {
  const { email } = claims
  if (typeof email !== 'string' || !email) throw new AccessNotAllowedError(`No email claim found in token set during callback`)
  const groups = Array.isArray(claims.groups) ? claims.groups : []
  if (!groups.includes(WEB_GROUP)) throw new AccessNotAllowedError(`User ${email} is not a member of the group ${WEB_GROUP}`)
  return { admin: groups.includes(ADMIN_GROUP), assistant: groups.includes(ASSISTANT_GROUP), email, name: pickName(claims) ?? email }
}

export function refusedName(claims: Record<string, unknown>): string {
  const email = typeof claims.email === 'string' && claims.email ? claims.email : undefined
  return pickName(claims) ?? email ?? 'Account'
}

function pickName(claims: Record<string, unknown>): string | undefined {
  for (const key of ['name', 'preferred_username', 'given_name']) {
    const value = claims[key]
    if (typeof value === 'string' && value) return value
  }
  return undefined
}
