import * as client from 'openid-client'
import { getSession } from './session'
import type { CookieStore, UserSession } from './session'
import { authenticationFailed } from '@/app/shared/_helper/BackendError'
import { config } from '@/app/shared/config'
import { findProjectsByOwner } from '@/app/cash/_data/Project'
import { getActualUrl } from '../_helper/UrlHelper'
import { logEvent } from '@/app/shared/_data/Event'
import { logger } from '@/app/shared/logger'
import { cookies as nextCookies } from 'next/headers'
import { AccessNotAllowedError, claimsIncomplete, refusedName, userFromClaims } from './claims'
import type { ClaimUser } from './claims'
import { nontransactional } from '@/app/shared/_external/db/access'

export async function getUserSession(alreadyParsedCookies?: CookieStore): Promise<UserSession | undefined> {
  const cookiesList = alreadyParsedCookies ?? (await nextCookies())
  const session = await getSession(cookiesList)
  return session.userInfo
}

/** The name for the user menu: the signed-in user, or else the account refused at the last sign-in. */
export async function getMenuUserName(): Promise<string | undefined> {
  const session = await getSession(await nextCookies())
  return session.userInfo?.name ?? session.refusedUser?.name
}

export async function getAuthenticatedUserSession(app?: string, alreadyParsedCookies?: CookieStore): Promise<UserSession> {
  const user = await getUserSession(alreadyParsedCookies)
  if (!user) throw authenticationFailed(`No user session found`)

  if (app && !user.applications.includes(app)) throw authenticationFailed(`User ${user.email} attempted to access unauthorized application ${app}`)

  return user
}

export async function startLogin(urlOrRequest: URL | Request, alreadyParsedCookies?: CookieStore): Promise<URL> {
  const code_verifier = client.randomPKCECodeVerifier()
  const code_challenge = await client.calculatePKCECodeChallenge(code_verifier)
  const parameters: Record<string, string> = {
    code_challenge,
    code_challenge_method: 'S256',
    redirect_uri: `${config.APP_URL}/shared/auth/callback`,
    scope: 'openid profile email groups',
    state: client.randomState(),
  }

  const session = await getSession(alreadyParsedCookies ?? (await nextCookies()))
  session.userInfo = undefined
  session.refusedUser = undefined
  session.code_verifier = code_verifier
  session.state = parameters.state
  session.originalUrlRelative = getActualUrl(urlOrRequest).toString()
  await session.save()

  const clientConfig = await getClientConfig()
  return client.buildAuthorizationUrl(clientConfig, parameters)
}

export async function callback(urlOrRequest: URL | Request): Promise<string> {
  const session = await getSession(await nextCookies())
  const url = getActualUrl(urlOrRequest)
  const clientConfig = await getClientConfig()
  const tokenSet = await client.authorizationCodeGrant(clientConfig, url, {
    expectedState: session.state,
    pkceCodeVerifier: session.code_verifier,
  })
  const idClaims = tokenSet.claims()
  if (!idClaims) throw authenticationFailed(`No claims found in token set during callback`)
  const claims: Record<string, unknown> = { ...idClaims }
  // The provider may deliver profile and groups only through the userinfo endpoint
  if (claimsIncomplete(claims)) Object.assign(claims, await client.fetchUserInfo(clientConfig, tokenSet.access_token, idClaims.sub))
  let claimUser: ClaimUser
  try {
    claimUser = userFromClaims(claims)
  } catch (error) {
    if (error instanceof AccessNotAllowedError) {
      session.userInfo = undefined
      session.refusedUser = { name: refusedName(claims) }
      await session.save()
    }
    throw error
  }
  const { admin, email, name } = claimUser
  const applications = await getApplications(email, admin)
  const result = session.originalUrlRelative ?? '/'
  const user = { applications, email, name }
  session.code_verifier = undefined
  session.state = undefined
  session.originalUrlRelative = undefined
  session.userInfo = user
  session.refusedUser = undefined
  await session.save()
  logger.info(`User ${email} logged in successfully`)
  await nontransactional(async c => logEvent(c, 'INFO', `User ${email} logged in`))
  return result
}

/** Ends the application session and returns the address that ends the session at the identity provider. */
export async function logout(): Promise<URL> {
  const session = await getSession(await nextCookies())
  const name = session.userInfo?.email ?? session.refusedUser?.name ?? 'unknown'
  session.userInfo = undefined
  session.refusedUser = undefined
  session.code_verifier = undefined
  session.state = undefined
  session.originalUrlRelative = undefined
  await session.save()
  logger.info(`User ${name} logged out successfully`)
  await nontransactional(async c => logEvent(c, 'INFO', `User ${name} logged out`))

  // VoidAuth only accepts https addresses of the deployed applications; without one it goes to its default page
  const parameters: Record<string, string> = {}
  if (config.APP_URL.startsWith('https:')) parameters.post_logout_redirect_uri = `${config.APP_URL}/shared/auth/out`
  return client.buildEndSessionUrl(await getClientConfig(), parameters)
}

async function getClientConfig(): Promise<client.Configuration> {
  clientConfigCache ??= client.discovery(new URL(config.OIDC.ISSUER), config.OIDC.CLIENT_ID, config.OIDC.CLIENT_SECRET)
  return clientConfigCache
}
let clientConfigCache: Promise<client.Configuration> | undefined = undefined

async function getApplications(email: string, admin: boolean): Promise<string[]> {
  // Everyone can access startpage and coeditor
  const result = ['startpage', 'coeditor']
  // Only members of the admin group can access admin pages
  if (admin) result.push('admin')
  // Only if you have a project you can access cash
  const projects = await nontransactional(async c => findProjectsByOwner(c, email))
  if (projects.length > 0) result.push('cash')

  return result
}
