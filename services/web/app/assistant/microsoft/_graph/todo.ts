import {
  deltaResponseSchema,
  graphApiRequest,
  identifyItem,
  isRemovedItem,
  listResponseSchema,
  readItem,
  toGraphDateTime,
  toInstant,
  toPlainDate,
} from '@/app/assistant/_external/microsoft-graph'
import { Mutex } from 'async-mutex'
import { Temporal } from 'temporal-polyfill'
import type { UserSession } from '@/app/shared/auth/session'
import { logger } from '@/app/shared/logger'
import { syncProblem } from '@/app/assistant/_external/microsoft-problems'
import type { MicrosoftProblem } from '@/app/assistant/_external/microsoft-problems'
import { z } from 'zod'

export interface MicrosoftTodoList {
  id: string
  displayName: string
  isOwner: boolean
  isShared: boolean
}

export interface MicrosoftTodoTask {
  id: string
  title: string
  status: 'notStarted' | 'inProgress' | 'completed' | 'waitingOnOthers' | 'deferred'
  body?: { content: string; contentType: 'text' | 'html' }
  dueDate?: Temporal.PlainDate
  reminderDateTime?: Temporal.Instant
  createdDateTime: Temporal.Instant
  lastModifiedDateTime: Temporal.Instant
  importance: 'low' | 'normal' | 'high'
  listName: string
}

export interface TodoTaskCounts {
  tasksDueToday: number
  tasksDueRestOfWeek: number
  tasksWithoutDate: number
}

export interface MicrosoftTodoWorker {
  getTodoCount: () => TodoTaskCounts
  getTodoLists: () => MicrosoftTodoList[]
  getTasks: (listId: string) => MicrosoftTodoTask[]
  getAllTasks: () => MicrosoftTodoTask[]
  getStatus: () => string
  getProblems: () => MicrosoftProblem[]
  createTask: (user: UserSession, listId: string, title: string, body?: string, reminderDateTime?: Temporal.Instant) => Promise<MicrosoftTodoTask>
  updateTask: (
    user: UserSession,
    listId: string,
    taskId: string,
    updates: { title?: string; body?: string; reminderDateTime?: Temporal.Instant; listId?: string },
  ) => Promise<MicrosoftTodoTask>
  completeTask: (user: UserSession, listId: string, taskId: string) => Promise<void>
  deleteTask: (user: UserSession, listId: string, taskId: string) => Promise<void>
  touch: () => void
}

export interface SerializedTodoTask {
  id: string
  title: string
  status: 'notStarted' | 'inProgress' | 'completed' | 'waitingOnOthers' | 'deferred'
  body?: { content: string; contentType: 'text' | 'html' }
  dueDate?: string
  reminderDateTime?: string
  createdDateTime: string
  lastModifiedDateTime: string
  importance: 'low' | 'normal' | 'high'
  listName: string
}

export async function getMicrosoftTodoWorker(user: UserSession): Promise<MicrosoftTodoWorker> {
  return await facadeMutex.runExclusive(() => {
    const existing = globalThis.msTodoWorkers?.get(user.email)
    if (existing) {
      existing.touch()
      return existing
    }
    const worker = createMicrosoftTodoWorker(user)
    globalThis.msTodoWorkers?.set(user.email, worker)
    return worker
  })
}

declare global {
  var msTodoWorkers: Map<string, MicrosoftTodoWorker> | undefined
}
globalThis.msTodoWorkers ??= new Map<string, MicrosoftTodoWorker>()

const facadeMutex = new Mutex()
const inactivityTimeoutMs = 5 * 60 * 1000
const deltaPollIntervalMs = 15 * 1000

function createMicrosoftTodoWorker(user: UserSession): MicrosoftTodoWorker {
  const userId = user.email
  let problems: MicrosoftProblem[] = []
  let lists: MicrosoftTodoList[] = []
  const tasks = new Map<string, MicrosoftTodoTask[]>()
  const tasksDeltaLinks = new Map<string, string>()
  let interval: NodeJS.Timeout | undefined
  let timeout: NodeJS.Timeout | undefined
  let status: 'connecting' | 'connected' | 'error' = 'connecting'

  function close(): void {
    if (interval) {
      clearInterval(interval)
      interval = undefined
    }
    if (timeout) {
      clearTimeout(timeout)
      timeout = undefined
    }
    globalThis.msTodoWorkers?.delete(userId)
    logger.info(`[MicrosoftTodoWorker] Worker stopped for user ${userId}`)
  }

  function touch(): void {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(close, inactivityTimeoutMs)
  }

  function getTodoLists(): MicrosoftTodoList[] {
    return lists
  }

  function getStatus(): string {
    return status
  }

  function getProblems(): MicrosoftProblem[] {
    return problems
  }

  function getTasks(listId: string): MicrosoftTodoTask[] {
    return tasks.get(listId) ?? []
  }

  function getAllTasks(): MicrosoftTodoTask[] {
    return [...tasks.values()].flatMap(t => t)
  }

  function getTodoCount(): TodoTaskCounts {
    const allTasks = getAllTasks().filter(t => t.status !== 'completed')
    const now = Temporal.Now.instant()
    const todayStart = now.toZonedDateTimeISO('UTC').with({ hour: 0, millisecond: 0, minute: 0, second: 0 }).toInstant()
    const todayEnd = todayStart.add({ hours: 24 })
    const weekEnd = todayStart.add({ hours: 7 * 24 })

    let tasksDueToday = 0
    let tasksDueRestOfWeek = 0
    let tasksWithoutDate = 0

    for (const task of allTasks) {
      let instant: Temporal.Instant | undefined
      if (task.reminderDateTime) instant = task.reminderDateTime
      else if (task.dueDate) instant = task.dueDate.toZonedDateTime({ plainTime: '00:00', timeZone: 'UTC' }).toInstant()

      if (!instant) tasksWithoutDate += 1
      else if (Temporal.Instant.compare(instant, todayStart) >= 0 && Temporal.Instant.compare(instant, todayEnd) < 0) tasksDueToday += 1
      else if (Temporal.Instant.compare(instant, todayEnd) >= 0 && Temporal.Instant.compare(instant, weekEnd) < 0) tasksDueRestOfWeek += 1
    }

    return { tasksDueRestOfWeek, tasksDueToday, tasksWithoutDate }
  }

  function addTaskToMemory(task: MicrosoftTodoTask, listId: string): void {
    const listTasks = tasks.get(listId) ?? []
    const existingIdx = listTasks.findIndex(t => t.id === task.id)
    if (existingIdx >= 0) listTasks[existingIdx] = task
    else listTasks.push(task)
    tasks.set(listId, listTasks)
  }

  function removeTaskFromMemory(taskId: string, listId: string): void {
    const listTasks = tasks.get(listId)
    if (!listTasks) return
    tasks.set(
      listId,
      listTasks.filter(t => t.id !== taskId),
    )
  }

  async function createTask(
    requestUser: UserSession,
    listId: string,
    title: string,
    body?: string,
    reminderDateTime?: Temporal.Instant,
  ): Promise<MicrosoftTodoTask> {
    try {
      const taskBody: Record<string, unknown> = { title }
      if (body) taskBody.body = { content: body, contentType: 'text' }
      if (reminderDateTime) taskBody.reminderDateTime = toGraphDateTime(reminderDateTime)
      const list = lists.find(l => l.id === listId)
      if (!list) throw new Error(`List with ID ${listId} not found`)
      logger.debug(`Create task in list ${listId} with body ${JSON.stringify(taskBody)}`)
      const result = await graphApiRequest(requestUser, `/me/todo/lists/${listId}/tasks`, async request => {
        const response = rawTodoTaskSchema.parse(await request.post(taskBody))
        return { ...convertTask(response), listName: list.displayName }
      })
      addTaskToMemory(result, listId)
      return result
    } catch (error: unknown) {
      logger.warn(`Failed to create Microsoft Todo task "${title}"`, error)
      throw error
    }
  }

  async function updateTask(
    requestUser: UserSession,
    listId: string,
    taskId: string,
    updates: { title?: string; body?: string; reminderDateTime?: Temporal.Instant; listId?: string },
  ): Promise<MicrosoftTodoTask> {
    try {
      const targetListId = updates.listId ?? listId
      const list = lists.find(l => l.id === targetListId)
      if (!list) throw new Error(`List with ID ${targetListId} not found`)
      const patchBody: Record<string, unknown> = {}
      if (updates.title !== undefined) patchBody.title = updates.title
      if (updates.body !== undefined) patchBody.body = { content: updates.body, contentType: 'text' }
      if (updates.reminderDateTime !== undefined) patchBody.reminderDateTime = toGraphDateTime(updates.reminderDateTime)
      logger.debug(`Update task ${taskId} with ${JSON.stringify(patchBody)}`)
      const result = await graphApiRequest(requestUser, `/me/todo/lists/${targetListId}/tasks/${taskId}`, async request => {
        const response = rawTodoTaskSchema.parse(await request.patch(patchBody))
        return { ...convertTask(response), listName: list.displayName }
      })
      if (targetListId !== listId) removeTaskFromMemory(taskId, listId)
      addTaskToMemory(result, targetListId)
      return result
    } catch (error: unknown) {
      logger.warn(`Failed to update Microsoft Todo task "${taskId}"`, error)
      throw error
    }
  }

  async function completeTask(requestUser: UserSession, listId: string, taskId: string): Promise<void> {
    try {
      logger.debug(`Complete task ${taskId}`)
      await graphApiRequest(requestUser, `/me/todo/lists/${listId}/tasks/${taskId}`, async request => {
        await request.patch({ status: 'completed' })
      })
      const listTasks = tasks.get(listId)
      if (listTasks) {
        const idx = listTasks.findIndex(t => t.id === taskId)
        if (idx >= 0) listTasks[idx] = { ...listTasks[idx], status: 'completed' }
      }
    } catch (error: unknown) {
      logger.warn(`Failed to complete Microsoft Todo task "${taskId}"`, error)
      throw error
    }
  }

  async function deleteTask(requestUser: UserSession, listId: string, taskId: string): Promise<void> {
    try {
      logger.debug(`Delete task ${taskId}`)
      await graphApiRequest(requestUser, `/me/todo/lists/${listId}/tasks/${taskId}`, async request => {
        await request.delete()
      })
      removeTaskFromMemory(taskId, listId)
    } catch (error: unknown) {
      logger.warn(`Failed to delete Microsoft Todo task "${taskId}"`, error)
      throw error
    }
  }

  async function doInitialFetch(): Promise<void> {
    const response = await graphApiRequest(user, '/me/todo/lists', async request => listResponseSchema.parse(await request.get()))
    problems = problems.filter(p => p.kind === 'sync')
    lists = response.value.map(item => read(item, todoListSchema, list => list)).filter(list => list !== undefined)
    tasks.clear()
    tasksDeltaLinks.clear()
    for (const list of lists) await syncListTasks(list, `/me/todo/lists/${list.id}/tasks/delta`)

    const listCount = lists.length
    const taskCount = getAllTasks().length
    logger.debug(`[MicrosoftTodoWorker] Initial fetch complete for user ${userId}: ${String(listCount)} lists, ${String(taskCount)} tasks`)
  }

  async function doDeltaPoll(): Promise<void> {
    for (const list of lists) {
      const deltaLink = tasksDeltaLinks.get(list.id)
      if (!deltaLink) throw new Error('Delta link is not set. Initial fetch must be completed before delta polling can occur.')
      await syncListTasks(list, deltaLink, true)
    }
    logger.debug(`[MicrosoftTodoWorker] Delta poll complete for user ${userId}: ${String(getAllTasks().length)} tasks`)
  }

  async function syncListTasks(list: MicrosoftTodoList, url: string, isUpdate = false): Promise<void> {
    let currentUrl: string | undefined = url
    while (currentUrl) {
      const deltaResult: z.infer<typeof deltaResponseSchema> = await graphApiRequest(user, currentUrl, async request =>
        deltaResponseSchema.parse(await request.get()),
      )
      for (const item of deltaResult.value) applyTaskChange(item, list, isUpdate)
      if (deltaResult['@odata.nextLink']) {
        currentUrl = deltaResult['@odata.nextLink']
      } else {
        if (deltaResult['@odata.deltaLink']) tasksDeltaLinks.set(list.id, deltaResult['@odata.deltaLink'])
        currentUrl = undefined
      }
    }
  }

  function applyTaskChange(item: unknown, list: MicrosoftTodoList, isUpdate: boolean): void {
    const { id } = identifyItem(item)
    if (isRemovedItem(item)) {
      removeTaskFromMemory(id, list.id)
      problems = problems.filter(p => p.itemId !== id)
      return
    }
    const task = read(item, rawTodoTaskSchema, convertTask)
    if (!task) {
      // An update may carry only the changed properties, so a full fetch decides whether the task is really unreadable
      if (isUpdate && getTasks(list.id).some(t => t.id === id)) throw new Error('A changed task could not be read')
      removeTaskFromMemory(id, list.id)
      return
    }
    addTaskToMemory({ ...task, listName: list.displayName }, list.id)
  }

  function read<T, R>(item: unknown, schema: z.ZodType<T>, convert: (raw: T, onUnknownZone: (timeZone: string) => void) => R): R | undefined {
    const { id } = identifyItem(item)
    const result = readItem(item, 'tasks', schema, convert)
    problems = [...problems.filter(p => p.itemId !== id), ...result.problems]
    return result.value
  }

  status = 'connecting'
  doInitialFetch()
    .then(() => {
      status = 'connected'
      problems = problems.filter(p => p.kind !== 'sync')
    })
    .catch((error: unknown) => {
      status = 'error'
      problems = [syncProblem('tasks', error), ...problems.filter(p => p.kind !== 'sync')]
      logger.warn(`[MicrosoftTodoWorker] Initial fetch failed for user ${userId}`, error)
    })
  interval = setInterval(() => {
    doDeltaPoll().catch((error: unknown) => {
      logger.warn(`[MicrosoftTodoWorker] Poll crash for user ${userId}`, error)
      status = 'connecting'
      doInitialFetch()
        .then(() => {
          status = 'connected'
          problems = problems.filter(p => p.kind !== 'sync')
        })
        .catch((refetchError: unknown) => {
          status = 'error'
          problems = [syncProblem('tasks', refetchError), ...problems.filter(p => p.kind !== 'sync')]
          logger.warn(`[MicrosoftTodoWorker] Re-fetch after poll crash failed for user ${userId}`, refetchError)
        })
    })
  }, deltaPollIntervalMs)
  timeout = setTimeout(close, inactivityTimeoutMs)

  return {
    completeTask,
    createTask,
    deleteTask,
    getAllTasks,
    getProblems,
    getStatus,
    getTasks,
    getTodoCount,
    getTodoLists,
    touch,
    updateTask,
  }
}

const dateTimeTimeZoneSchema = z.object({ dateTime: z.string(), timeZone: z.string() })

const rawTodoTaskSchema = z.object({
  body: z.object({ content: z.string(), contentType: z.enum(['text', 'html']) }).optional(),
  createdDateTime: z.string(),
  dueDateTime: dateTimeTimeZoneSchema.optional(),
  id: z.string(),
  importance: z.enum(['low', 'normal', 'high']),
  lastModifiedDateTime: z.string(),
  reminderDateTime: dateTimeTimeZoneSchema.optional(),
  status: z.enum(['notStarted', 'inProgress', 'completed', 'waitingOnOthers', 'deferred']),
  title: z.string(),
})

const todoListSchema = z.object({
  displayName: z.string(),
  id: z.string(),
  isOwner: z.boolean(),
  isShared: z.boolean(),
}) satisfies z.ZodType<MicrosoftTodoList>

type RawTodoTask = z.infer<typeof rawTodoTaskSchema>

function convertTask(raw: RawTodoTask, onUnknownZone?: (timeZone: string) => void): Omit<MicrosoftTodoTask, 'listName'> {
  return {
    body: raw.body,
    createdDateTime: toInstant(raw.createdDateTime, ''),
    dueDate: raw.dueDateTime ? toPlainDate(raw.dueDateTime.dateTime) : undefined,
    id: raw.id,
    importance: raw.importance,
    lastModifiedDateTime: toInstant(raw.lastModifiedDateTime, ''),
    reminderDateTime: raw.reminderDateTime ? toInstant(raw.reminderDateTime.dateTime, raw.reminderDateTime.timeZone, onUnknownZone) : undefined,
    status: raw.status,
    title: raw.title,
  }
}
