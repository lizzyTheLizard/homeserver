import { describe, expect, it } from 'vitest'
import { AccessNotAllowedError, claimsIncomplete, refusedName, userFromClaims } from './claims'

describe('userFromClaims', () => {
  it('accepts a member of the group web', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'dev'], name: 'Anna' })).toEqual({ admin: false, assistant: false, email: 'a@b.ch', name: 'Anna' })
  })

  it('makes a member of the group web_admin an administrator', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'web_admin'] }).admin).toBe(true)
  })

  it('does not take the VoidAuth group admin as web_admin', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'admin'] }).admin).toBe(false)
  })

  it('grants the assistant to a member of the group web_assistant only', () => {
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'web_assistant'] }).assistant).toBe(true)
    expect(userFromClaims({ email: 'a@b.ch', groups: ['web', 'assistant', 'web_admin'] }).assistant).toBe(false)
  })

  it('refuses web_assistant without the group web', () => {
    expect(() => userFromClaims({ email: 'a@b.ch', groups: ['web_assistant'] })).toThrow(AccessNotAllowedError)
  })

  it('refuses web_admin without the group web', () => {
    expect(() => userFromClaims({ email: 'a@b.ch', groups: ['web_admin'] })).toThrow(AccessNotAllowedError)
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

describe('refusedName', () => {
  it('uses the name, else the e-mail address, else a placeholder', () => {
    expect(refusedName({ email: 'a@b.ch', preferred_username: 'anna' })).toBe('anna')
    expect(refusedName({ email: 'a@b.ch' })).toBe('a@b.ch')
    expect(refusedName({ email: '' })).toBe('Account')
  })
})

describe('claimsIncomplete', () => {
  it('asks for more when e-mail or groups are missing', () => {
    expect(claimsIncomplete({ groups: ['web'] })).toBe(true)
    expect(claimsIncomplete({ email: 'a@b.ch' })).toBe(true)
    expect(claimsIncomplete({ email: 'a@b.ch', groups: [] })).toBe(false)
  })
})
