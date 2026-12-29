// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type * as client from 'openid-client'
import { config } from '@/app/shared/config'
import { callback, getMenuUserName, getUserSession, logout, startLogin } from './auth'
import { AccessNotAllowedError } from './claims'

const cookies = new Map<string, string>()
let claims: Record<string, unknown> = {}

vi.mock('next/headers', () => ({
  cookies: async () =>
    Promise.resolve({
      get: (name: string) => (cookies.has(name) ? { name, value: cookies.get(name) } : undefined),
      set: (name: string, value: string) => cookies.set(name, value),
    }),
}))
vi.mock('openid-client', async importOriginal => {
  const actual = await importOriginal<typeof client>()
  const server = { authorization_endpoint: 'https://auth.test/auth', end_session_endpoint: 'https://auth.test/end', issuer: 'https://auth.test' }
  return {
    ...actual,
    authorizationCodeGrant: vi.fn(async () => Promise.resolve({ access_token: 'token', claims: () => claims })),
    discovery: vi.fn(async () => Promise.resolve(new actual.Configuration(server, 'web', 'secret'))),
    fetchUserInfo: vi.fn(async () => Promise.resolve({ sub: 's1' })),
  }
})
vi.mock('@/app/cash/_data/Project', () => ({ findProjectsByOwner: vi.fn(async () => Promise.resolve([])) }))
vi.mock('@/app/shared/_data/Event', () => ({ logEvent: vi.fn() }))

beforeEach(() => {
  cookies.clear()
  config.APP_URL = 'http://localhost:3000'
})

describe('callback', () => {
  it('grants the admin application to the group web_admin only', async () => {
    claims = { email: 'a@b.ch', groups: ['web'], sub: 's1' }
    await signIn()
    expect((await getUserSession())?.applications).not.toContain('admin')

    claims = { email: 'a@b.ch', groups: ['web', 'web_admin'], sub: 's1' }
    await signIn()
    expect((await getUserSession())?.applications).toContain('admin')
  })

  it.each([
    ['a missing group', { email: 'a@b.ch', groups: [], name: 'Anna', sub: 's1' }],
    ['a missing e-mail', { groups: ['web'], name: 'Anna', sub: 's1' }],
  ])('remembers the name but creates no session for %s', async (_case, refused) => {
    claims = refused
    await expect(signIn()).rejects.toThrow(AccessNotAllowedError)
    expect(await getUserSession()).toBeUndefined()
    expect(await getMenuUserName()).toBe('Anna')
  })

  it('forgets the refused account when the next sign-in starts', async () => {
    claims = { email: 'a@b.ch', groups: [], sub: 's1' }
    await expect(signIn()).rejects.toThrow(AccessNotAllowedError)
    await startLogin(new URL('http://localhost:3000/'))
    expect(await getMenuUserName()).toBeUndefined()
  })
})

describe('logout', () => {
  it('forgets the signed-in and the refused user', async () => {
    claims = { email: 'a@b.ch', groups: [], sub: 's1' }
    await expect(signIn()).rejects.toThrow(AccessNotAllowedError)
    await logout()
    expect(await getMenuUserName()).toBeUndefined()
  })

  it('returns to the logged-out page of an https application', async () => {
    config.APP_URL = 'https://www.gutschi.site'
    const url = await logout()
    expect(url.origin + url.pathname).toBe('https://auth.test/end')
    expect(url.searchParams.get('client_id')).toBe('web')
    expect(url.searchParams.get('post_logout_redirect_uri')).toBe('https://www.gutschi.site/shared/auth/out')
  })

  it('sends no return address for an application without https', async () => {
    const url = await logout()
    expect(url.searchParams.get('client_id')).toBe('web')
    expect(url.searchParams.has('post_logout_redirect_uri')).toBe(false)
  })
})

async function signIn() {
  return callback(new URL('http://localhost:3000/shared/auth/callback?code=c&state=s'))
}
