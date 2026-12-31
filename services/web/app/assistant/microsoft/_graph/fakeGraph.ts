import type * as GraphClientModule from '@microsoft/microsoft-graph-client'
import { setMicrosoftToken } from '@/app/assistant/_external/microsoft-token'
import { transactional } from '@/app/shared/_external/db/access'
import type { UserSession } from '@/app/shared/auth/session'

/** Canned Graph responses by URL. While none are set, the real client is used, so live tests in the same file still work. */
export const graph: { responses?: Record<string, unknown>; sent: { url: string; prefer?: string }[] } = { sent: [] }

export function fakeGraphClient(actual: typeof GraphClientModule) {
  function init(...args: Parameters<typeof actual.Client.init>) {
    return graph.responses ? { api: fakeRequest } : actual.Client.init(...args)
  }
  return { ...actual, Client: { init } }
}

export async function connectedUser(id: string): Promise<UserSession> {
  const user = { applications: ['assistant'], email: `${id}@test.com`, name: 'A' }
  const token = { access_token: 'a', expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r' }
  await transactional(async db => setMicrosoftToken(db, user.email, token))
  return user
}

function fakeRequest(url: string) {
  let prefer: string | undefined
  async function send(): Promise<unknown> {
    graph.sent.push({ prefer, url })
    return Promise.resolve(graph.responses?.[url])
  }
  const request = {
    get: send,
    header: (_name: string, value: string) => {
      prefer = value
      return request
    },
    post: send,
    query: () => request,
    select: () => request,
  }
  return request
}
