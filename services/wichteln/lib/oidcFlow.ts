import _ from 'server-only'
import * as client from 'openid-client'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { getConfig } from './config'
import { claimsIncomplete, userFromClaims } from './oidc'
import type { SignedInUser } from './oidc'
import { safeContinuePath } from './continuePath'

const FLOW_COOKIE = 'wichtel_oidc'

interface FlowState {
  verifier?: string
  state?: string
  next?: string
}

export function callbackUrl(): string {
  return `${getConfig().appUrl}/auth/callback`
}

/** Starts the authorization code flow with PKCE and returns the provider's sign-in address. */
export async function startLogin(next: string | null | undefined): Promise<URL> {
  const verifier = client.randomPKCECodeVerifier()
  const state = client.randomState()
  const flow = await flowSession()
  flow.next = safeContinuePath(next)
  flow.state = state
  flow.verifier = verifier
  await flow.save()

  const parameters: Record<string, string> = {
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    redirect_uri: callbackUrl(),
    scope: 'openid profile email groups',
    state,
  }
  return client.buildAuthorizationUrl(await getClientConfig(), parameters)
}

/** Completes the flow: exchanges the code and returns the user and where to continue. Throws on any failure. */
export async function finishLogin(requestUrl: URL): Promise<{ user: SignedInUser; next: string }> {
  const stored = await flowSession()
  const { next, state, verifier } = stored
  stored.destroy()
  if (!next || !state || !verifier) throw new Error('No sign-in in progress')
  const flow = { next, state, verifier }

  const currentUrl = new URL(`${callbackUrl()}${requestUrl.search}`)
  const clientConfig = await getClientConfig()
  const tokens = await client.authorizationCodeGrant(clientConfig, currentUrl, { expectedState: flow.state, pkceCodeVerifier: flow.verifier })
  const idClaims = tokens.claims()
  if (!idClaims) throw new Error('No claims in the token')

  const claims: Record<string, unknown> = { ...idClaims }
  // The provider may deliver the profile and groups only through the userinfo endpoint
  if (claimsIncomplete(claims)) Object.assign(claims, await client.fetchUserInfo(clientConfig, tokens.access_token, idClaims.sub))
  const user = userFromClaims(claims)
  if (!user) throw new Error('The token carries no username or e-mail address')
  return { next: flow.next, user }
}

let clientConfigCache: Promise<client.Configuration> | undefined

async function getClientConfig(): Promise<client.Configuration> {
  const config = getConfig()
  clientConfigCache ??= client
    .discovery(new URL(config.oidcIssuer), config.oidcClientId, config.oidcClientSecret, client.ClientSecretPost(config.oidcClientSecret))
    .catch((error: unknown) => {
      clientConfigCache = undefined
      throw error
    })
  return clientConfigCache
}

async function flowSession() {
  return getIronSession<FlowState>(await cookies(), {
    cookieName: FLOW_COOKIE,
    cookieOptions: { httpOnly: true, path: '/auth', sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    password: getConfig().sessionSecret,
    ttl: 600,
  })
}
