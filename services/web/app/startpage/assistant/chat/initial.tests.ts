import { beforeEach, describe, expect, test, vi } from 'vitest'
import { generateInitialMessages, getPrecipitationString } from './initial'
import { Temporal } from 'temporal-polyfill'

const mocks = vi.hoisted(() => ({
  calendarWorker: vi.fn(),
  getCurrentToken: vi.fn(),
  mailWorker: vi.fn(),
  todoWorker: vi.fn(),
}))

vi.mock('@/app/shared/logger', () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))
vi.mock('@/app/startpage/microsoft/_external/graph', () => ({ getCurrentToken: mocks.getCurrentToken }))
vi.mock('@/app/startpage/microsoft/_external/mail', () => ({ getMicrosoftMailWorker: mocks.mailWorker }))
vi.mock('@/app/startpage/microsoft/_external/todo', () => ({ getMicrosoftTodoWorker: mocks.todoWorker }))
vi.mock('@/app/startpage/microsoft/_external/calendar', () => ({ getMicrosoftCalendarWorker: mocks.calendarWorker }))
vi.mock('@/app/startpage/whatsapp/_external/whatsapp', () => ({
  ensureWhatsappStarted: vi.fn(),
  getWhatsappChats: vi.fn(),
  getWhatsappStatus: vi.fn(async () => Promise.resolve({ type: 'closed' })),
}))
vi.mock('@/app/startpage/assistant/_external/openstreetmap', () => ({ getLocationDescription: vi.fn(async () => Promise.resolve('Zurich')) }))
vi.mock('@/app/startpage/assistant/_external/openmeteo', async () => {
  const { Temporal: T } = await import('temporal-polyfill')
  return {
    openmeteoRequest: vi.fn(async () => {
      const today = T.Now.plainDateISO().toString()
      const hourly: Record<string, unknown> = {}
      for (let hour = 0; hour < 24; hour += 1)
        hourly[`${today}T${String(hour).padStart(2, '0')}:00`] = { precipitation: 0, temperature: 12, weather_condition: 'Clear sky' }
      return Promise.resolve({ daily: { [today]: { sunrise: `${today}T06:00`, sunset: `${today}T20:00` } }, hourly })
    }),
    parseOpenMeteoData: (data: unknown) => data,
  }
})

function makeHourly(entries: { time: string; condition: string }[]): Record<string, Record<string, unknown>> {
  const hourly: Record<string, Record<string, unknown>> = {}
  for (const { time, condition } of entries) hourly[`2026-07-15T${time}:00`] = { precipitation: 0.5, temperature: 20, weather_condition: condition }

  return hourly
}

function dt(time: string): Temporal.PlainDateTime {
  return Temporal.PlainDateTime.from(`2026-07-15T${time}:00`)
}

describe('getPrecipitationString', () => {
  test('returns no rain when no precipitation events', () => {
    const hourly = makeHourly([
      { condition: 'Clear sky', time: '14:00' },
      { condition: 'Partly cloudy', time: '15:00' },
      { condition: 'Overcast', time: '16:00' },
    ])
    expect(getPrecipitationString(hourly, dt('14:00'))).toBe('No rain to be expected.')
  })

  test('reports a single precipitation event later', () => {
    const hourly = makeHourly([
      { condition: 'Clear sky', time: '12:00' },
      { condition: 'Clear sky', time: '13:00' },
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Clear sky', time: '16:00' },
    ])
    expect(getPrecipitationString(hourly, dt('12:00'))).toBe('Light rain expected at around 14:00.')
  })

  test('reports continuing until when currently precipitating with clearing', () => {
    const hourly = makeHourly([
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Clear sky', time: '16:00' },
    ])
    expect(getPrecipitationString(hourly, dt('14:00'))).toBe('Light rain is expected to continue until around 16:00.')
  })

  test('reports continuing indefinitely when currently precipitating with no clearing', () => {
    const hourly = makeHourly([
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Light rain', time: '16:00' },
    ])
    expect(getPrecipitationString(hourly, dt('14:00'))).toBe('Light rain is expected to continue.')
  })

  test('reports two events with first starting now', () => {
    const hourly = makeHourly([
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Clear sky', time: '16:00' },
      { condition: 'Moderate rain', time: '17:00' },
      { condition: 'Moderate rain', time: '18:00' },
      { condition: 'Clear sky', time: '19:00' },
    ])
    expect(getPrecipitationString(hourly, dt('14:00'))).toBe('Light rain is expected to continue until around 16:00, then moderate rain afterwards.')
  })

  test('reports two future events', () => {
    const hourly = makeHourly([
      { condition: 'Clear sky', time: '12:00' },
      { condition: 'Clear sky', time: '13:00' },
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Clear sky', time: '16:00' },
      { condition: 'Heavy rain', time: '17:00' },
      { condition: 'Heavy rain', time: '18:00' },
      { condition: 'Clear sky', time: '19:00' },
    ])
    expect(getPrecipitationString(hourly, dt('12:00'))).toBe('Light rain expected at around 14:00 until around 16:00, then heavy rain afterwards.')
  })

  test('reports three events', () => {
    const hourly = makeHourly([
      { condition: 'Clear sky', time: '12:00' },
      { condition: 'Light rain', time: '13:00' },
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Clear sky', time: '15:00' },
      { condition: 'Moderate rain', time: '16:00' },
      { condition: 'Moderate rain', time: '17:00' },
      { condition: 'Clear sky', time: '18:00' },
      { condition: 'Heavy snow', time: '19:00' },
      { condition: 'Heavy snow', time: '20:00' },
      { condition: 'Clear sky', time: '21:00' },
    ])
    expect(getPrecipitationString(hourly, dt('12:00'))).toBe(
      'Light rain expected at around 13:00 until around 15:00, then moderate rain until around 18:00, heavy snow afterwards.',
    )
  })

  test('reports single event with no clearing before end of data', () => {
    const hourly = makeHourly([
      { condition: 'Clear sky', time: '14:00' },
      { condition: 'Light rain', time: '15:00' },
      { condition: 'Light rain', time: '16:00' },
      { condition: 'Light rain', time: '17:00' },
    ])
    expect(getPrecipitationString(hourly, dt('14:00'))).toBe('Light rain expected at around 15:00.')
  })

  test('ignores entries before the current hour', () => {
    const hourly = makeHourly([
      { condition: 'Light rain', time: '14:00' },
      { condition: 'Clear sky', time: '15:00' },
      { condition: 'Moderate rain', time: '16:00' },
    ])
    expect(getPrecipitationString(hourly, dt('15:00'))).toBe('Moderate rain expected at around 16:00.')
  })
})

describe('generateInitialMessages Microsoft part', () => {
  const user = { applications: ['startpage'], email: 'a@test.com', name: 'A' }
  const context = { location: { lat: 47, lon: 8 } }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  async function openingMessage(): Promise<string> {
    const chunks: string[] = []
    await generateInitialMessages(user, context, event => {
      if (event.type === 'stream_response') chunks.push(event.chunk)
    })
    return chunks.join('')
  }

  test('without a token it reports not connected at once and does not start the workers', async () => {
    mocks.getCurrentToken.mockResolvedValue(undefined)
    const started = Date.now()

    const message = await openingMessage()

    expect(Date.now() - started).toBeLessThan(1000)
    expect(message).toContain('Microsoft is not connected.')
    expect(message).not.toContain('not connected in time')
    expect(mocks.mailWorker).not.toHaveBeenCalled()
    expect(mocks.todoWorker).not.toHaveBeenCalled()
    expect(mocks.calendarWorker).not.toHaveBeenCalled()
  })

  test('with a token and connected workers it summarizes mail, tasks and events', async () => {
    mocks.getCurrentToken.mockResolvedValue({ access_token: 'a', expires_at: 1, refresh_token: 'r' })
    mocks.mailWorker.mockResolvedValue({
      getInboxCount: () => ({ focused: 3, focusedUnread: 1, other: 2 }),
      getProblems: () => [],
      getStatus: () => 'connected',
    })
    mocks.todoWorker.mockResolvedValue({
      getProblems: () => [],
      getStatus: () => 'connected',
      getTodoCount: () => ({ tasksDueRestOfWeek: 2, tasksDueToday: 1, tasksWithoutDate: 0 }),
    })
    mocks.calendarWorker.mockResolvedValue({
      getEventCount: () => ({ eventsThisWeek: 9, eventsToday: 4 }),
      getProblems: () => [],
      getStatus: () => 'connected',
    })

    const message = await openingMessage()

    expect(message).toContain('**3** focused emails')
    expect(message).toContain('**1** tasks due today')
    expect(message).toContain('**4** events today')
  })
  test('without problems it mentions none', async () => {
    connect([])

    expect(await openingMessage()).not.toContain('Problems with Microsoft data')
  })

  test('it reports a skipped item without its name', async () => {
    connect([{ area: 'calendar', id: '1', kind: 'unreadable', message: '"Click here" could not be read' }])

    const message = await openingMessage()

    expect(message).toContain('**Problems with Microsoft data:** Calendar: 1 item could not be read. See the Microsoft page')
    expect(message).not.toContain('Click here')
  })

  test('it reports the reason of a failed part', async () => {
    connect([{ area: 'calendar', id: 's', kind: 'sync', message: 'Reading from Microsoft failed: Graph is down' }], 'error')

    const message = await openingMessage()

    expect(message).toContain('not connected in time')
    expect(message).toContain('Calendar: Reading from Microsoft failed: Graph is down')
  }, 40000)

  test('an error while reading Microsoft data keeps the rest of the greeting', async () => {
    mocks.getCurrentToken.mockRejectedValue(new Error('refresh failed'))

    const message = await openingMessage()

    expect(message).toContain('Reading your Microsoft data failed.')
    expect(message).toContain('Zurich')
    expect(message).toContain('WhatsApp is not connected.')
  })

  function connect(problems: unknown[], calendarStatus = 'connected'): void {
    const worker = { getProblems: () => [], getStatus: () => 'connected' }
    mocks.getCurrentToken.mockResolvedValue({ access_token: 'a', expires_at: 1, refresh_token: 'r' })
    mocks.mailWorker.mockResolvedValue({ ...worker, getInboxCount: () => ({ focused: 0, focusedUnread: 0, other: 0 }) })
    mocks.todoWorker.mockResolvedValue({ ...worker, getTodoCount: () => ({ tasksDueRestOfWeek: 0, tasksDueToday: 0, tasksWithoutDate: 0 }) })
    mocks.calendarWorker.mockResolvedValue({
      getEventCount: () => ({ eventsThisWeek: 0, eventsToday: 0 }),
      getProblems: () => problems,
      getStatus: () => calendarStatus,
    })
  }
})
