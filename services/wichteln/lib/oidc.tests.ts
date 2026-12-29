import { describe, expect, test } from 'vitest'
import { claimsIncomplete, userFromClaims } from './oidc'

describe('userFromClaims', () => {
  test('reads username and e-mail from the claims', () => {
    expect(userFromClaims({ email: 'anna@example.com', preferred_username: 'anna', sub: 's1' })).toEqual({
      admin: false,
      profile: { email: 'anna@example.com', name: 'anna', subject: 's1' },
    })
  })

  test('recognises the administrator by the group', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'wichteln-admin'], preferred_username: 'anna', sub: 's1' })?.admin).toBe(true)
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web'], preferred_username: 'anna', sub: 's1' })?.admin).toBe(false)
  })

  test('refuses a token without username, e-mail or subject', () => {
    expect(userFromClaims({ email: 'a@b.ch', sub: 's1' })).toBeNull()
    expect(userFromClaims({ preferred_username: 'anna', sub: 's1' })).toBeNull()
    expect(userFromClaims({ email: 'a@b.ch', preferred_username: 'anna' })).toBeNull()
    expect(userFromClaims({ email: ' ', preferred_username: 'anna', sub: 's1' })).toBeNull()
  })
})

describe('claimsIncomplete', () => {
  test('asks the userinfo endpoint when username, e-mail or groups are missing', () => {
    expect(claimsIncomplete({ email: 'a@b.ch', groups: [], preferred_username: 'anna' })).toBe(false)
    expect(claimsIncomplete({ email: 'a@b.ch', preferred_username: 'anna' })).toBe(true)
    expect(claimsIncomplete({ groups: [], preferred_username: 'anna' })).toBe(true)
    expect(claimsIncomplete({ email: 'a@b.ch', groups: [] })).toBe(true)
  })
})
