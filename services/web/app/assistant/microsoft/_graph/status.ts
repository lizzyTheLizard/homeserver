import { getMicrosoftCalendarWorker } from './calendar'
import type { MicrosoftCalendarEvent, SerializedCalendarEvent } from './calendar'
import { getMicrosoftMailWorker } from './mail'
import type { MicrosoftMessageFull, MicrosoftMessageListItem, SerializedMessageFull, SerializedMessageListItem } from './mail'
import { getMicrosoftTodoWorker } from './todo'
import type { MicrosoftTodoTask, SerializedTodoTask } from './todo'
import type { UserSession } from '@/app/shared/auth/session'
import { getUserInfo } from '@/app/assistant/_external/microsoft-graph'
import type { MicrosoftUserInfo } from '@/app/assistant/_external/microsoft-graph'
import type { MicrosoftProblem } from '@/app/assistant/_external/microsoft-problems'

export interface MicrosoftConnectionStatus {
  mailStatus: string
  todoStatus: string
  calendarStatus: string
  problems: MicrosoftProblem[]
}

export interface MicrosoftStatus extends MicrosoftConnectionStatus {
  connected: boolean
  userInfo?: MicrosoftUserInfo
  messages: SerializedMessageListItem[]
  todos: SerializedTodoTask[]
  events: SerializedCalendarEvent[]
}

export async function readMicrosoftStatus(user: UserSession): Promise<MicrosoftStatus> {
  const userInfo = await getUserInfo(user)
  if (!userInfo) {
    return {
      calendarStatus: 'connecting',
      connected: false,
      events: [],
      mailStatus: 'connecting',
      messages: [],
      problems: [],
      todoStatus: 'connecting',
      todos: [],
    }
  }
  const [mailWorker, todoWorker, calendarWorker] = await Promise.all([
    getMicrosoftMailWorker(user),
    getMicrosoftTodoWorker(user),
    getMicrosoftCalendarWorker(user),
  ])
  const mailStatus = mailWorker.getStatus()
  const todoStatus = todoWorker.getStatus()
  const calendarStatus = calendarWorker.getStatus()
  const problems = [mailWorker, todoWorker, calendarWorker].flatMap(w => w.getProblems())
  const allConnected = mailStatus === 'connected' && todoStatus === 'connected' && calendarStatus === 'connected'
  if (!allConnected) return { calendarStatus, connected: true, events: [], mailStatus, messages: [], problems, todoStatus, todos: [], userInfo }

  const messages = mailWorker.getInboxMessages().map(serializeMessageListItem)
  const todos = todoWorker
    .getAllTasks()
    .filter(t => t.status !== 'completed')
    .map(serializeTodoTask)
  const events = calendarWorker.getAllEvents().map(serializeCalendarEvent)
  return { calendarStatus, connected: true, events, mailStatus, messages, problems, todoStatus, todos, userInfo }
}

export async function readMicrosoftConnectionStatus(user: UserSession): Promise<MicrosoftConnectionStatus> {
  const userInfo = await getUserInfo(user)
  if (!userInfo) return { calendarStatus: 'connecting', mailStatus: 'connecting', problems: [], todoStatus: 'connecting' }
  const [mailWorker, todoWorker, calendarWorker] = await Promise.all([
    getMicrosoftMailWorker(user),
    getMicrosoftTodoWorker(user),
    getMicrosoftCalendarWorker(user),
  ])
  const problems = [mailWorker, todoWorker, calendarWorker].flatMap(w => w.getProblems())
  return { calendarStatus: calendarWorker.getStatus(), mailStatus: mailWorker.getStatus(), problems, todoStatus: todoWorker.getStatus() }
}

export async function readMicrosoftMessage(user: UserSession, messageId: string): Promise<SerializedMessageFull | undefined> {
  const mailWorker = await getMicrosoftMailWorker(user)
  const msg = await mailWorker.getMessage(messageId)
  if (!msg) return undefined
  return serializeMessageFull(msg)
}

function serializeCalendarEvent(event: MicrosoftCalendarEvent): SerializedCalendarEvent {
  return {
    body: event.body,
    bodyPreview: event.bodyPreview,
    calendarName: event.calendarName,
    createdDateTime: event.createdDateTime.toString(),
    end: event.end.toString(),
    id: event.id,
    importance: event.importance,
    isAllDay: event.isAllDay,
    isCancelled: event.isCancelled,
    lastModifiedDateTime: event.lastModifiedDateTime.toString(),
    location: event.location,
    organizer: event.organizer,
    sensitivity: event.sensitivity,
    showAs: event.showAs,
    start: event.start.toString(),
    subject: event.subject,
  }
}

function serializeTodoTask(task: MicrosoftTodoTask): SerializedTodoTask {
  return {
    body: task.body,
    createdDateTime: task.createdDateTime.toString(),
    dueDate: task.dueDate?.toString(),
    id: task.id,
    importance: task.importance,
    lastModifiedDateTime: task.lastModifiedDateTime.toString(),
    listName: task.listName,
    reminderDateTime: task.reminderDateTime?.toString(),
    status: task.status,
    title: task.title,
  }
}

function serializeMessageListItem(msg: MicrosoftMessageListItem): SerializedMessageListItem {
  return {
    bodyPreview: msg.bodyPreview,
    from: msg.from,
    id: msg.id,
    inferenceClassification: msg.inferenceClassification,
    isRead: msg.isRead,
    receivedDateTime: msg.receivedDateTime.toString(),
    subject: msg.subject,
    toRecipients: msg.toRecipients,
  }
}

function serializeMessageFull(msg: MicrosoftMessageFull): SerializedMessageFull {
  return {
    ...serializeMessageListItem(msg),
    body: msg.body,
  }
}
