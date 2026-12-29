import type { Profile } from './store'

export const ADMIN_GROUP = 'wichteln-admin'

export interface SignedInUser {
  profile: Profile
  admin: boolean
}

/** True when the ID token alone lacks something Wichteln needs and the userinfo endpoint has to be asked. */
export function claimsIncomplete(claims: Record<string, unknown>): boolean {
  return !text(claims.preferred_username) || !text(claims.email) || !Array.isArray(claims.groups)
}

/**
 * Reads the signed-in user from OIDC claims. The username (`preferred_username`)
 * and the e-mail address are mandatory; the administrator is a member of the
 * group `wichteln-admin`. Returns `null` when a mandatory claim is missing.
 */
export function userFromClaims(claims: Record<string, unknown>): SignedInUser | null {
  const subject = text(claims.sub)
  const name = text(claims.preferred_username)
  const email = text(claims.email)
  if (!subject || !name || !email) return null

  const groups = Array.isArray(claims.groups) ? claims.groups : []
  return { admin: groups.includes(ADMIN_GROUP), profile: { email, name, subject } }
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}
