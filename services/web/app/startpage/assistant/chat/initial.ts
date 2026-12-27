import type { AssistantEvent, InitialContext } from './types'
import { ensureWhatsappStarted, getWhatsappChats, getWhatsappStatus } from '@/app/startpage/whatsapp/_external/whatsapp'
import { openmeteoRequest, parseOpenMeteoData } from '@/app/startpage/assistant/_external/openmeteo'
import type { MicrosoftProblem } from '@/app/startpage/microsoft/_external/problems'
import type { ModelMessage } from 'ai'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import fs from 'fs'
import { getCurrentToken } from '@/app/startpage/microsoft/_external/graph'
import { getLocationDescription } from '@/app/startpage/assistant/_external/openstreetmap'
import { getMicrosoftCalendarWorker } from '@/app/startpage/microsoft/_external/calendar'
import { getMicrosoftMailWorker } from '@/app/startpage/microsoft/_external/mail'
import { getMicrosoftTodoWorker } from '@/app/startpage/microsoft/_external/todo'
import { join } from 'path'
import { logger } from '@/app/shared/logger'
import { summarizeProblems } from '@/app/startpage/microsoft/_external/problems'
import { z } from 'zod'

const SYSTEM_PROMPT_PATH = join(process.cwd(), 'app', 'startpage', 'assistant', 'chat', 'system.md')
const systemMessageTemplate = fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf-8')

export async function generateInitialMessages(
  user: UserSession,
  initialContext: InitialContext,
  emit: (event: AssistantEvent) => void,
): Promise<ModelMessage[]> {
  // Initialize all the needed data. Do this in a particular order to avoid unnecessary waiting time.
  logger.info(`Generating initial messages for user ${user.email} with context: ${JSON.stringify(initialContext)}`)
  const greeting = getGreeting()
  const weather = getWeather(initialContext)
  const microsoft = getMicrosoft(user)
  const whatsapp = getWhatsapp(user)
  const parts = await Promise.all([greeting, weather, microsoft, whatsapp])

  // Now we can generate the actual messages
  const systemMessage = getSystemMessage(initialContext)
  const initialMessage = parts.map(part => part.text).join('')
  const actions = parts.reverse().flatMap(part => part.actions)

  // Now we emit the message to the client, start with a tool_call to clean existing messages
  emit({ chunk: initialMessage, type: 'stream_response' })
  emit({ type: 'finished_response' })
  emit({ actions, type: 'got_actions' })
  logger.debug(`Finished initial message generation.`)
  return [
    { content: systemMessage, role: 'system' },
    { content: initialMessage, role: 'assistant' },
  ]
}

async function getGreeting(): Promise<PartResult> {
  const hour = new Date().getHours()
  const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
  const result = { actions: [], text: `Good ${timeOfDay}!\n\n` }
  return Promise.resolve(result)
}

async function getWeather(initialContext: InitialContext): Promise<PartResult> {
  const { location } = initialContext
  const today = Temporal.Now.plainDateISO().toString()
  const tomorrow = Temporal.Now.plainDateISO().add({ days: 1 }).toString()
  const params = {
    daily: 'sunrise,sunset',
    end_date: tomorrow,
    hourly: 'temperature_2m,precipitation,weather_code',
    start_date: today,
  }
  const [city, data] = await Promise.all([getLocationDescription(location), openmeteoRequest(location.lat, location.lon, params)])
  const daily = parseOpenMeteoData(data.daily)
  const hourly = parseOpenMeteoData(data.hourly)
  const temperatures = Object.entries(hourly)
    .filter(([timeKey]) => timeKey.startsWith(today))
    .map(([, point]) => z.number().parse(point.temperature))
  const minTemp = Math.min(...temperatures)
  const maxTemp = Math.max(...temperatures)
  const timeStr = `${Temporal.Now.plainDateTimeISO().toString().substring(0, 13)}:00`
  const current = hourly[timeStr]
  let text = ''
  text += `Currently the weather is **${z.string().parse(current.weather_condition)}** with **${z.number().parse(current.temperature).toString()}°C,** in **${city}**.  `
  text += `During the day, the temperature will rise to **${maxTemp.toString()}°C** and drop to **${minTemp.toString()}°C** in the evening.  `
  text += `The sun will rise at **${formatTime(z.string().parse(daily[today].sunrise))}** and set at **${formatTime(z.string().parse(daily[today].sunset))}**. `
  text += getPrecipitationString(hourly, Temporal.Now.plainDateTimeISO())
  text += '\n\n'
  return {
    actions: ['Get Todays Weather Details', "Get Tomorrow's Weather Details", 'Get a Weekly Weather Forecast'],
    text,
  }
}

export function getPrecipitationString(hourly: Record<string, Record<string, unknown>>, now: Temporal.PlainDateTime): string {
  const today = now.toString().substring(0, 10)
  const currentHour = `${now.toString().substring(0, 13)}:00`
  const entries = Object.entries(hourly)
    .filter(([timeKey]) => timeKey.startsWith(today) && timeKey >= currentHour)
    .sort(([a], [b]) => a.localeCompare(b))

  const events: { condition: string; start: string; end: string; isNow: boolean; noClearing: boolean }[] = []
  let i = 0
  while (i < entries.length) {
    const [, point] = entries[i]
    const pointCondition = z.string().parse(point.weather_condition)
    if (!PRECIPITATION_CONDITIONS.has(pointCondition)) {
      i += 1
      continue
    }

    const condition = pointCondition.toLowerCase()
    const start = entries[i][0].substring(11, 16)
    let j = i + 1
    while (j < entries.length && z.string().parse(entries[j][1].weather_condition).toLowerCase() === condition) j += 1
    const end = j < entries.length ? entries[j][0].substring(11, 16) : entries[j - 1][0].substring(11, 16)
    events.push({
      condition,
      end,
      isNow: entries[i][0].startsWith(currentHour),
      noClearing: j >= entries.length,
      start,
    })
    i = j
  }

  if (events.length === 0) return 'No rain to be expected.'

  const first = events[0]
  if (events.length === 1) {
    if (first.isNow) {
      if (first.noClearing) return capitalize(`${first.condition} is expected to continue.`)
      return capitalize(`${first.condition} is expected to continue until around ${first.end}.`)
    }
    return capitalize(`${first.condition} expected at around ${first.start}.`)
  }

  let result = first.isNow
    ? `${first.condition} is expected to continue until around ${first.end}`
    : `${first.condition} expected at around ${first.start} until around ${first.end}`
  for (let k = 1; k < events.length; k += 1) {
    if (k === 1) result += `, then ${events[k].condition}`
    else result += `, ${events[k].condition}`
    if (k === events.length - 1) result += ' afterwards.'
    else result += ` until around ${events[k].end}`
  }
  return capitalize(result)
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const PRECIPITATION_CONDITIONS = new Set([
  'Light drizzle',
  'Moderate drizzle',
  'Dense drizzle',
  'Light freezing drizzle',
  'Dense freezing drizzle',
  'Light rain',
  'Moderate rain',
  'Heavy rain',
  'Light freezing rain',
  'Heavy freezing rain',
  'Light snow',
  'Moderate snow',
  'Heavy snow',
  'Snow grains',
  'Light rain showers',
  'Moderate rain showers',
  'Heavy rain showers',
  'Light snow showers',
  'Heavy snow showers',
  'Slight or moderate thunderstorm',
  'Thunderstorm with slight hail',
  'Thunderstorm with heavy hail',
])

function formatTime(input: string): string {
  const date = new Date(input)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

async function getMicrosoft(user: UserSession): Promise<PartResult> {
  try {
    return await summarizeMicrosoft(user)
  } catch (error: unknown) {
    logger.warn(`Could not read the Microsoft data for the greeting of user ${user.email}`, error)
    return { actions: [], text: 'Reading your Microsoft data failed. ' }
  }
}

async function summarizeMicrosoft(user: UserSession): Promise<PartResult> {
  // Without a token the workers can never connect, so do not wait for them
  if (!(await getCurrentToken(user))) return { actions: [], text: 'Microsoft is not connected. ' }
  const [mailWorker, todoWorker, calendarWorker] = await Promise.all([
    getMicrosoftMailWorker(user),
    getMicrosoftTodoWorker(user),
    getMicrosoftCalendarWorker(user),
  ])

  for (let i = 0; i < 300; i += 1) {
    const connected = [mailWorker, todoWorker, calendarWorker].reduce((p, s) => p && s.getStatus() === 'connected', true)
    if (connected) break
    if (i === 299) {
      logger.error(
        `Microsoft services not connected for user ${user.email}. Mail: ${mailWorker.getStatus()}, Todo: ${todoWorker.getStatus()}, Calendar: ${calendarWorker.getStatus()}`,
      )
      return { actions: [], text: `Microsoft services not connected in time. ${describeProblems([mailWorker, todoWorker, calendarWorker])}` }
    }
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  const actions: string[] = []
  let text = ''

  const inboxCount = mailWorker.getInboxCount()
  const totalInboxCount = inboxCount.focused + inboxCount.other
  text += `You have **${inboxCount.focused.toString()}** focused emails (${inboxCount.focusedUnread.toString()} unread) and ${inboxCount.other.toString()} others. `
  if (totalInboxCount > 0) actions.push('Get Outlook Overview')

  const todoCount = todoWorker.getTodoCount()
  const totalTaskCount = todoCount.tasksDueToday + todoCount.tasksDueRestOfWeek + todoCount.tasksWithoutDate
  text += `You have **${todoCount.tasksDueToday.toString()}** tasks due today and **${(todoCount.tasksDueRestOfWeek + todoCount.tasksWithoutDate).toString()}** tasks due this week. `
  if (totalTaskCount > 0) actions.push('Show task overview')

  const eventCount = calendarWorker.getEventCount()
  text += `You have **${eventCount.eventsToday.toString()}** events today and **${eventCount.eventsThisWeek.toString()}** in this week. `
  text += describeProblems([mailWorker, todoWorker, calendarWorker])
  actions.push('Show Calendar Overview')

  return { actions, text }
}

function describeProblems(workers: { getProblems: () => MicrosoftProblem[] }[]): string {
  const problems = workers.flatMap(w => w.getProblems())
  if (problems.length === 0) return ''
  return `\n\n**Problems with Microsoft data:** ${summarizeProblems(problems)}. See the Microsoft page for details.\n\n`
}

async function getWhatsapp(user: UserSession): Promise<PartResult> {
  await ensureWhatsappStarted(user.email)
  const status = await getWhatsappStatus(user.email)
  if (status.type !== 'connected') return { actions: [], text: 'WhatsApp is not connected. ' }
  const chats = await getWhatsappChats(user.email)
  const unarchived = chats.filter(c => !c.isArchived).length
  const text = `There are **${unarchived.toString()}** unarchived WhatsApp chats. `
  const actions = unarchived > 0 ? ['Get WhatsApp Overview'] : []
  return { actions, text }
}

function getSystemMessage(initialContext: InitialContext): string {
  const { location } = initialContext
  const locationDescription = `Latitude: ${location.lat.toString()}, Longitude: ${location.lon.toString()}`
  return systemMessageTemplate.replace('{{LOCATION}}', locationDescription).replace('{{DATE}}', Temporal.Now.plainDateTimeISO().toString())
}

interface PartResult {
  text: string
  actions: string[]
}
