import { authenticationFailed } from '@/app/shared/_helper/BackendError'

export const WEB_GROUP = 'web'

export class AccessNotAllowedError extends Error {
  constructor(email: string) {
    super(`User ${email} is not a member of the group ${WEB_GROUP}`)
    this.name = 'AccessNotAllowedError'
  }
}

export interface ClaimUser {
  email: string
  name: string
}

/** True when the ID token alone is not enough and the userinfo endpoint has to be asked. */
export function claimsIncomplete(claims: Record<string, unknown>): boolean {
  return typeof claims.email !== 'string' || !claims.email || !Array.isArray(claims.groups)
}

/**
 * Reads the signed-in user from OIDC claims. Requires an e-mail claim and the
 * membership in the group `web`; the group is granted manually in VoidAuth.
 */
export function userFromClaims(claims: Record<string, unknown>): ClaimUser {
  const { email } = claims
  if (typeof email !== 'string' || !email) throw authenticationFailed(`No email claim found in token set during callback`)
  const groups = Array.isArray(claims.groups) ? claims.groups : []
  if (!groups.includes(WEB_GROUP)) throw new AccessNotAllowedError(email)
  return { email, name: pickName(claims) ?? email }
}

function pickName(claims: Record<string, unknown>): string | undefined {
  for (const key of ['name', 'preferred_username', 'given_name']) {
    const value = claims[key]
    if (typeof value === 'string' && value) return value
  }
  return undefined
}
