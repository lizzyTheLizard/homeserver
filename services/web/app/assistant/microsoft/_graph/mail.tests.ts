import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { getMicrosoftMailWorker } from './mail'
import { setMicrosoftToken } from '@/app/assistant/_external/microsoft-token'
import { transactional } from '@/app/shared/_external/db/access'
import { connectedUser, graph } from './fakeGraph'

vi.mock('@microsoft/microsoft-graph-client', async importOriginal => (await import('./fakeGraph')).fakeGraphClient(await importOriginal()))

const { TEST_MICROSOFT_REFRESH_TOKEN } = process.env

describe.skipIf(!TEST_MICROSOFT_REFRESH_TOKEN)('microsoft-mail', () => {
  const token = TEST_MICROSOFT_REFRESH_TOKEN! // oxlint-disable-line
  let user: UserSession

  beforeAll(async () => {
    user = { applications: ['assistant'], email: 'mail-test@test.com', name: 'Test' }
    await transactional(async db =>
      setMicrosoftToken(db, user.email, {
        access_token: '',
        expires_at: 0,
        refresh_token: token,
      }),
    )
  })

  test('getInboxMessages returns messages', async () => {
    const worker = await getMicrosoftMailWorker(user)
    const messages = worker.getInboxMessages()

    expect(Array.isArray(messages)).toBe(true)
    if (messages.length > 0) {
      expect(messages[0]).toHaveProperty('id')
      expect(messages[0]).toHaveProperty('subject')
      expect(messages[0].receivedDateTime).toBeInstanceOf(Temporal.Instant)
      expect(typeof messages[0].isRead).toBe('boolean')
    }
  }, 30000)

  test('getInboxCount returns counts', async () => {
    const worker = await getMicrosoftMailWorker(user)
    const counts = worker.getInboxCount()

    expect(typeof counts.focused).toBe('number')
    expect(typeof counts.focusedUnread).toBe('number')
    expect(typeof counts.other).toBe('number')
    expect(typeof counts.otherUnread).toBe('number')
  })

  test('getMessage returns full message', async () => {
    const worker = await getMicrosoftMailWorker(user)
    const messages = worker.getInboxMessages()
    if (messages.length === 0) return

    const message = await worker.getMessage(messages[0].id)

    expect(message).toBeDefined()
    if (message) {
      expect(message.id).toBe(messages[0].id)
      expect(message.body).toBeDefined()
      expect(message.body.contentType).toBeDefined()
      expect(message.body.content).toBeDefined()
    }
  })
})

describe('mail worker with a fake Graph', () => {
  const message = {
    bodyPreview: '',
    from: { emailAddress: { address: 'a@b.c' } },
    id: 'm1',
    isRead: false,
    receivedDateTime: Temporal.Now.instant().toString(),
    subject: 'Hi',
    toRecipients: [],
  }

  beforeEach(() => {
    graph.responses = { '/me/mailFolders/inbox/messages/delta': { '@odata.deltaLink': 'mail-delta', value: [message, { id: 'm2', subject: 'Broken' }] } }
  })

  test('a bad message leaves the others readable', async ({ task }) => {
    const worker = await getMicrosoftMailWorker(await connectedUser(task.id))
    await vi.waitFor(() => {
      expect(worker.getStatus()).toBe('connected')
    })

    expect(worker.getInboxMessages().map(m => m.id)).toEqual(['m1'])
    expect(worker.getProblems()).toMatchObject([{ area: 'mail', kind: 'unreadable' }])
  })
})
