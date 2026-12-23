import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { getConfig } from './config'

const VARIABLES = {
  APP_URL: 'https://wichteln.example.com/',
  DB_CONNECTION_STRING: 'postgres://localhost/db',
  OIDC_CLIENT_ID: 'wichteln',
  OIDC_CLIENT_SECRET: 'secret',
  OIDC_ISSUER: 'https://auth.example.com/oidc',
  SESSION_SECRET: 'a-session-secret-that-is-long-enough',
}

describe('getConfig', () => {
  const original = { ...process.env }

  beforeEach(() => {
    Object.assign(process.env, VARIABLES)
  })

  afterEach(() => {
    process.env = { ...original }
  })

  test('reads the complete configuration and drops a trailing slash of the app address', () => {
    expect(getConfig()).toEqual({
      appUrl: 'https://wichteln.example.com',
      dbConnectionString: 'postgres://localhost/db',
      oidcClientId: 'wichteln',
      oidcClientSecret: 'secret',
      oidcIssuer: 'https://auth.example.com/oidc',
      sessionSecret: 'a-session-secret-that-is-long-enough',
    })
  })

  test.each(Object.keys(VARIABLES))('fails closed without %s', name => {
    delete process.env[name]
    expect(() => getConfig()).toThrow(name)
  })

  test('refuses a session secret shorter than 32 characters', () => {
    process.env.SESSION_SECRET = 'too-short'
    expect(() => getConfig()).toThrow('at least 32')
  })

  test('has no administrator password setting any more', () => {
    expect(Object.keys(getConfig())).not.toContain('adminPassword')
  })
})
