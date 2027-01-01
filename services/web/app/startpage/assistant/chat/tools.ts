import type { ToolSet } from 'ai'
import type { UserSession } from '@/app/shared/auth/session'
import createGeolocationTools from '@/app/assistant/_tools/geolocation-tools'
import createMicrosoftCalendarTools from '@/app/assistant/microsoft/_tools/microsoft-calendar-tools'
import createMicrosoftMailTools from '@/app/assistant/microsoft/_tools/microsoft-mail-tools'
import createMicrosoftTodoTools from '@/app/assistant/microsoft/_tools/microsoft-todo-tools'
import createSkillsTools from '../_tools/skills-tools'
import createWeatherTools from '@/app/assistant/_tools/weather-tools'
import createWhatsappTools from '@/app/assistant/whatsapp/_tools/whatsapp-tools'
import { logger } from '@/app/shared/logger'

const TOOL_FACTORIES: ((user: UserSession) => ToolSet)[] = [
  createGeolocationTools,
  createMicrosoftCalendarTools,
  createMicrosoftMailTools,
  createMicrosoftTodoTools,
  createSkillsTools,
  createWeatherTools,
  createWhatsappTools,
]

export async function getTools(user: UserSession): Promise<ToolSet> {
  const allTools: ToolSet = {}
  for (const createTools of TOOL_FACTORIES) Object.assign(allTools, createTools(user))
  logger.debug(`Loaded ${Object.keys(allTools).length.toString()} tools`)
  return Promise.resolve(allTools)
}
