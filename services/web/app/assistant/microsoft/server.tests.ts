import { afterEach, describe, expect, test, vi } from 'vitest'
import { checkMicrosoftStatus, connectMicrosoft, disconnectMicrosoft, loadMessage, loadMicrosoftStatus } from './server'
import { getMicrosoftToken, setMicrosoftToken } from '../_external/microsoft-token'
import { readMicrosoftConnectionStatus, readMicrosoftMessage, readMicrosoftStatus } from './_external/status'
import type { UserSession } from '@/app/shared/auth/session'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { getLoginRedirectUrl } from '../_external/microsoft-graph'
import { nontransactional } from '@/app/shared/_external/db/access'

vi.mock('@/app/shared/auth/auth', async () => {
  const actual = await vi.importActual('@/app/shared/auth/auth')
  return { ...actual, getAuthenticatedUserSession: vi.fn() }
})
vi.mock('../_external/microsoft-graph', () => ({ getLoginRedirectUrl: vi.fn() }))
vi.mock('./_external/status', () => ({ readMicrosoftConnectionStatus: vi.fn(), readMicrosoftMessage: vi.fn(), readMicrosoftStatus: vi.fn() }))

const { mockWarn } = vi.hoisted(() => ({ mockWarn: vi.fn<(message: string) => void>() }))
vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: mockWarn } }))

const mockStatus = {
  calendarStatus: 'connected',
  connected: true,
  events: [],
  mailStatus: 'connected',
  messages: [],
  problems: [],
  todoStatus: 'connected',
  todos: [],
  userInfo: { displayName: 'Test User', id: 'user-123', mail: 'user@example.com', userPrincipalName: 'user@example.com' },
}

afterEach(() => {
  vi.clearAllMocks()
})

function signIn(email: string, applications = ['assistant']): UserSession {
  const user: UserSession = { applications, email, name: 'Test User' }
  vi.mocked(getAuthenticatedUserSession).mockImplementation(async app => {
    if (app && !applications.includes(app)) throw new Error('Unauthorized application')
    return Promise.resolve(user)
  })
  return user
}

describe('loadMicrosoftStatus', () => {
  test('reads the status for the signed-in user', async ({ task }) => {
    const user = signIn(task.id)
    vi.mocked(readMicrosoftStatus).mockResolvedValue(mockStatus)

    expect(await loadMicrosoftStatus()).toEqual(mockStatus)
    expect(readMicrosoftStatus).toHaveBeenCalledWith(user)
  })

  test('logs and rethrows a failure', async ({ task }) => {
    signIn(task.id)
    vi.mocked(readMicrosoftStatus).mockRejectedValue(new Error('Graph is down'))

    await expect(loadMicrosoftStatus()).rejects.toThrow('Graph is down')
    expect(mockWarn).toHaveBeenCalledTimes(1)
    expect(mockWarn.mock.calls[0][0]).toContain('Graph is down')
  })

  test('is rejected without a session', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('No user session found'))

    await expect(loadMicrosoftStatus()).rejects.toThrow('No user session found')
    expect(readMicrosoftStatus).not.toHaveBeenCalled()
  })
})

describe('checkMicrosoftStatus and loadMessage', () => {
  test('check reads the connection status', async ({ task }) => {
    const user = signIn(task.id)
    const status = { calendarStatus: 'connected', mailStatus: 'connected', problems: [], todoStatus: 'connecting' }
    vi.mocked(readMicrosoftConnectionStatus).mockResolvedValue(status)

    expect(await checkMicrosoftStatus()).toEqual(status)
    expect(readMicrosoftConnectionStatus).toHaveBeenCalledWith(user)
  })

  test('loadMessage reads the message for the signed-in user', async ({ task }) => {
    const user = signIn(task.id)
    vi.mocked(readMicrosoftMessage).mockResolvedValue(undefined)

    expect(await loadMessage('m1')).toBeUndefined()
    expect(readMicrosoftMessage).toHaveBeenCalledWith(user, 'm1')
  })
})

describe('without the assistant application', () => {
  test('every action is refused', async ({ task }) => {
    signIn(task.id, ['startpage'])

    await expect(loadMicrosoftStatus()).rejects.toThrow('Unauthorized application')
    await expect(checkMicrosoftStatus()).rejects.toThrow('Unauthorized application')
    await expect(loadMessage('m1')).rejects.toThrow('Unauthorized application')
    await expect(connectMicrosoft()).rejects.toThrow('Unauthorized application')
    await expect(disconnectMicrosoft()).rejects.toThrow('Unauthorized application')
    expect(readMicrosoftStatus).not.toHaveBeenCalled()
  })
})

describe('connectMicrosoft', () => {
  test('returns the login redirect URL for the callback of this application', async ({ task }) => {
    signIn(task.id)
    vi.mocked(getLoginRedirectUrl).mockResolvedValue(new URL('https://login.microsoftonline.com/authorize'))

    const result = await connectMicrosoft()

    expect(result).toEqual({ data: 'https://login.microsoftonline.com/authorize', success: true })
    expect(vi.mocked(getLoginRedirectUrl).mock.calls[0][0]).toMatch(/\/assistant\/microsoft\/callback$/)
  })

  test('reports a failure', async ({ task }) => {
    signIn(task.id)
    vi.mocked(getLoginRedirectUrl).mockRejectedValue(new Error('discovery failed'))

    const result = await connectMicrosoft()

    expect(result.success).toBe(false)
  })
})

describe('disconnectMicrosoft', () => {
  test('removes the stored token of the signed-in user only', async ({ task }) => {
    const user = signIn(task.id)
    const token = { access_token: 'a', expires_at: 1, refresh_token: 'r' }
    await nontransactional(async db => {
      await setMicrosoftToken(db as never, user.email, token)
      await setMicrosoftToken(db as never, `other-${task.id}`, token)
    })

    const result = await disconnectMicrosoft()

    expect(result.success).toBe(true)
    await nontransactional(async db => {
      expect(await getMicrosoftToken(db as never, user.email)).toBeUndefined()
      expect(await getMicrosoftToken(db as never, `other-${task.id}`)).toEqual(token)
    })
  })
})
