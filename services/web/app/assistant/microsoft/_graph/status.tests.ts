import { describe, expect, test, vi } from 'vitest'
import { connectedUser, graph } from './fakeGraph'
import { readMicrosoftStatus } from './status'

vi.mock('@microsoft/microsoft-graph-client', async importOriginal => (await import('./fakeGraph')).fakeGraphClient(await importOriginal()))

describe('readMicrosoftStatus', () => {
  test('carries the problems of all three workers', async ({ task }) => {
    graph.responses = {
      '/me': { displayName: 'A', id: '1', mail: 'a@b.c', userPrincipalName: 'a@b.c' },
      '/me/calendarView/delta': { '@odata.deltaLink': 'calendar-delta', value: [{ id: 'bad' }] },
      '/me/calendars': { value: [] },
      '/me/mailFolders/inbox/messages/delta': { '@odata.deltaLink': 'mail-delta', value: [{ id: 'bad' }] },
      '/me/todo/lists': { value: [{ id: 'bad' }] },
    }
    const user = await connectedUser(task.id)

    await vi.waitFor(async () => {
      const status = await readMicrosoftStatus(user)
      expect(status.problems.map(p => p.area).toSorted()).toEqual(['calendar', 'mail', 'tasks'])
    })
  })
})
