import { describe, expect, it } from 'vitest'
import { AccessNotAllowedError, claimsIncomplete, userFromClaims } from './claims'

describe('userFromClaims', () => {
  it('accepts a member of the group web', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'dev'], name: 'Anna' })).toEqual({ email: 'a@b.ch', name: 'Anna' })
  })

  it('falls back to the username and then the e-mail for the name', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web'], preferred_username: 'anna' }).name).toBe('anna')
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web'] }).name).toBe('a@b.ch')
  })

  it('refuses a user without the group web', () => {
    expect(() => userFromClaims({ email: 'a@b.ch', groups: ['dev'] })).toThrow(AccessNotAllowedError)
  })

  it('refuses a token without groups', () => {
    expect(() => userFromClaims({ email: 'a@b.ch' })).toThrow(AccessNotAllowedError)
  })

  it('refuses a token without e-mail as not allowed', () => {
    expect(() => userFromClaims({ groups: ['web'] })).toThrow(AccessNotAllowedError)
    expect(() => userFromClaims({ email: '', groups: ['web'] })).toThrow('No email claim')
  })
})

describe('claimsIncomplete', () => {
  it('asks for more when e-mail or groups are missing', () => {
    expect(claimsIncomplete({ groups: ['web'] })).toBe(true)
    expect(claimsIncomplete({ email: 'a@b.ch' })).toBe(true)
    expect(claimsIncomplete({ email: 'a@b.ch', groups: [] })).toBe(false)
  })
})
