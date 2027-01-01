import type { ToolSet } from 'ai'
import type { UserSession } from '@/app/shared/auth/session'
import createGeolocationTools from '../_tools/geolocation-tools'
import createSkillTools from '../_tools/skill-tools'
import createWeatherTools from '../_tools/weather-tools'
import createMicrosoftCalendarTools from '../microsoft/_tools/microsoft-calendar-tools'
import createMicrosoftMailTools from '../microsoft/_tools/microsoft-mail-tools'
import createMicrosoftTodoTools from '../microsoft/_tools/microsoft-todo-tools'
import createWhatsappTools from '../whatsapp/_tools/whatsapp-tools'

/** Tools that only read and therefore run without asking. */
export const READING_TOOLS = [
  'get_detailed_weather',
  'get_location_by_name',
  'get_outlook_inbox',
  'get_outlook_mail',
  'get_outlook_mails_from_sender',
  'get_weather_forecast',
  'get_whatsapp_messages',
  'get_whatsapp_overview',
  'list_all_whatsapp_chats',
  'list_calendar_events',
  'list_calendars',
  'list_todo_lists',
  'list_todo_tasks',
  'list_whatsapp_chats',
  'load_skill',
]

/** Tools that send, create, change or archive something and therefore need the user's approval. */
export const CHANGING_TOOLS = [
  'archive_outlook_mail',
  'archive_outlook_mails_from_sender',
  'archive_whatsapp_chat',
  'complete_todo_task',
  'create_calendar_event',
  'create_todo_task',
  'send_outlook_mail',
  'send_whatsapp_message',
  'update_todo_task',
]

export const toolApproval: Record<string, 'user-approval'> = Object.fromEntries(CHANGING_TOOLS.map(name => [name, 'user-approval']))

export function createChatTools(user: UserSession): ToolSet {
  return {
    ...createGeolocationTools(),
    ...createMicrosoftCalendarTools(user),
    ...createMicrosoftMailTools(user),
    ...createMicrosoftTodoTools(user),
    ...createSkillTools(user),
    ...createWeatherTools(),
    ...createWhatsappTools(user),
  }
}
