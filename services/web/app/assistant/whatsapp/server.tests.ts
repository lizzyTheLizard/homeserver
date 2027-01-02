import { afterEach, describe, expect, test, vi } from 'vitest'
import { archiveChat, disconnectAccount, getStatus, loadData, loadMessages, sendChatMessage } from './server'
import {
  archiveWhatsappChat,
  disconnectWhatsapp,
  getWhatsappChats,
  getWhatsappMessages,
  getWhatsappStatus,
  sendWhatsappMessage,
  startWhatsapp,
} from '../_external/waha'
import type { UserSession } from '@/app/shared/auth/session'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

vi.mock('@/app/shared/auth/auth', async () => {
  const actual = await vi.importActual('@/app/shared/auth/auth')
  return { ...actual, getAuthenticatedUserSession: vi.fn() }
})
vi.mock('../_external/waha', () => ({
  archiveWhatsappChat: vi.fn(),
  disconnectWhatsapp: vi.fn(),
  getWhatsappChats: vi.fn(),
  getWhatsappMessages: vi.fn(),
  getWhatsappStatus: vi.fn(),
  sendWhatsappMessage: vi.fn(),
  startWhatsapp: vi.fn(),
}))

const { mockWarn } = vi.hoisted(() => ({ mockWarn: vi.fn<(message: string) => void>() }))
vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: mockWarn } }))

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

describe('loadData', () => {
  test('loads the chats of a connected account for the signed-in user', async ({ task }) => {
    signIn(task.id)
    const chats = [{ id: 'c1', isArchived: false, isGroup: false, lastMessageTimestamp: '2026-01-01T00:00:00Z', name: 'Chat' }]
    vi.mocked(startWhatsapp).mockResolvedValue({ type: 'connected' })
    vi.mocked(getWhatsappChats).mockResolvedValue(chats)

    expect(await loadData()).toEqual({ chats, status: { type: 'connected' } })
    expect(getWhatsappChats).toHaveBeenCalledWith(task.id)
  })

  test('does not load chats while not connected', async ({ task }) => {
    signIn(task.id)
    vi.mocked(startWhatsapp).mockResolvedValue({ qr: 'qr', type: 'needAuth' })

    expect(await loadData()).toEqual({ chats: [], status: { qr: 'qr', type: 'needAuth' } })
    expect(getWhatsappChats).not.toHaveBeenCalled()
  })

  test('reports a bridge failure as closed with the error', async ({ task }) => {
    signIn(task.id)
    vi.mocked(startWhatsapp).mockRejectedValue(new Error('bridge down'))

    expect(await loadData()).toEqual({ chats: [], error: 'bridge down', status: { type: 'closed' } })
    expect(mockWarn).toHaveBeenCalled()
  })
})

describe('without the assistant application', () => {
  test('nothing reaches the bridge', async ({ task }) => {
    signIn(task.id, ['startpage'])

    await expect(loadData()).rejects.toThrow('Unauthorized application')
    await expect(loadMessages('c1')).rejects.toThrow('Unauthorized application')
    expect((await sendChatMessage('c1', 'hi')).success).toBe(false)
    expect(startWhatsapp).not.toHaveBeenCalled()
    expect(sendWhatsappMessage).not.toHaveBeenCalled()
  })
})

describe('loadMessages', () => {
  test('loads the messages for the signed-in user', async ({ task }) => {
    signIn(task.id)
    vi.mocked(getWhatsappMessages).mockResolvedValue([])

    expect(await loadMessages('123@s.whatsapp.net')).toEqual({ data: [], success: true })
    expect(getWhatsappMessages).toHaveBeenCalledWith(task.id, '123@s.whatsapp.net')
  })

  test('logs and reports a failure', async ({ task }) => {
    signIn(task.id)
    vi.mocked(getWhatsappMessages).mockRejectedValue(new Error('bridge down'))

    expect(await loadMessages('x')).toEqual({ error: 'bridge down', success: false })
    expect(mockWarn.mock.calls[0][0]).toContain('bridge down')
  })
})

describe('actions', () => {
  test('call the bridge for the signed-in user', async ({ task }) => {
    signIn(task.id)
    vi.mocked(getWhatsappStatus).mockResolvedValue({ type: 'closed' })

    expect(await getStatus()).toEqual({ data: { type: 'closed' }, success: true })
    expect((await archiveChat('c1', true)).success).toBe(true)
    expect((await sendChatMessage('c1', 'hi')).success).toBe(true)
    expect((await disconnectAccount()).success).toBe(true)

    expect(archiveWhatsappChat).toHaveBeenCalledWith(task.id, 'c1', true)
    expect(sendWhatsappMessage).toHaveBeenCalledWith(task.id, 'c1', 'hi')
    expect(disconnectWhatsapp).toHaveBeenCalledWith(task.id)
  })

  test('report a bridge failure', async ({ task }) => {
    signIn(task.id)
    vi.mocked(sendWhatsappMessage).mockRejectedValue(new Error('send failed'))

    expect(await sendChatMessage('c1', 'hi')).toEqual({ error: 'send failed', success: false })
  })

  test('are rejected without a session and do not call the bridge', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('No user session found'))

    expect((await sendChatMessage('c1', 'hi')).success).toBe(false)
    expect((await getStatus()).success).toBe(false)
    expect(sendWhatsappMessage).not.toHaveBeenCalled()
    expect(getWhatsappStatus).not.toHaveBeenCalled()
  })
})
