import {
  consumeStream,
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  validateUIMessages,
} from 'ai'
import type { ToolSet, UIMessage } from 'ai'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { applyApprovals, closeInterruptedCalls, denyPendingApprovals, toUIMessages } from '../_helper/uimessages.helpers'
import { findMessages, saveMessages } from '../../_data/Message'
import { findSkillsByOwner } from '../../_data/Skill'
import type { SkillSummary } from '../../_data/Skill'
import { getSystemSkills } from '../../_data/SystemSkill'
import { systemPrompt } from '../systemPrompt'
import { createChatTools, toolApproval } from '../tools'
import { MAX_TOOL_ITERATIONS, agentSettings } from '../../_external/groq'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getUserSession } from '@/app/shared/auth/auth'
import type { UserSession } from '@/app/shared/auth/session'
import { logger } from '@/app/shared/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function POST(request: Request): Promise<Response> {
  const user = await getUserSession()
  if (!user) return refuse(401, 'Not signed in')
  if (!user.applications.includes('assistant')) return refuse(403, 'Not allowed')
  const body = bodySchema.safeParse(await readJson(request))
  if (!body.success) return refuse(400, 'Invalid request')

  // One answer per chat at a time; there is a single web process
  const { chatId } = body.data
  if (busyChats.has(chatId)) return refuse(409, 'The previous answer is still running')
  busyChats.add(chatId)
  try {
    const response = await answer(user, body.data)
    if (!response.ok) busyChats.delete(chatId)
    return response
  } catch (error) {
    busyChats.delete(chatId)
    logger.error(`Could not answer in assistant chat ${chatId}`, error)
    return refuse(500, 'The chat could not be continued')
  }
}

const busyChats = new Set<string>()

/** Stores the request in the chat and streams the answer. The chat stays busy until the answer is stored. */
async function answer(user: UserSession, body: Body): Promise<Response> {
  const { chatId, location } = body
  const found = await nontransactional(async c => findMessages(c, chatId, user.email))
  if (!found) return refuse(404, 'Chat not found')
  const stored = toUIMessages(found)

  let history: UIMessage[]
  if ('message' in body) {
    const message: UIMessage = { id: createMessageId(), parts: [{ text: body.message, type: 'text' }], role: 'user' }
    history = [...closeInterruptedCalls(denyPendingApprovals(stored)), message]
  } else {
    const decided = applyApprovals(stored, body.approvals)
    if (!decided) return refuse(409, 'No such approval is pending')
    history = decided
  }

  const tools = createChatTools(user)
  const messages = await validateUIMessages({ messages: history, tools: withoutOutputSchemas(tools) })
  // Stored before anything runs: the message survives a failing model and a decision cannot be used twice
  await save(user, chatId, messages)

  const skills = await findAvailableSkills(user.email)
  const result = streamText({
    ...agentSettings,
    instructions: systemPrompt(location, skills),
    maxOutputTokens: 2048,
    messages: await convertToModelMessages(messages, { tools }),
    stopWhen: isStepCount(MAX_TOOL_ITERATIONS),
    toolApproval,
    tools,
  })

  const stream = toUIMessageStream({
    generateMessageId: createMessageId,
    onEnd: async ({ messages: all }) => {
      try {
        await save(user, chatId, all.filter(hasContent))
      } catch (error) {
        logger.error(`Could not store the answer of assistant chat ${chatId}`, error)
      } finally {
        busyChats.delete(chatId)
      }
    },
    onError: error => {
      logger.warn(`Error in assistant chat ${chatId}`, error)
      return error instanceof Error ? error.message : 'Something went wrong'
    },
    originalMessages: messages,
    sendReasoning: false,
    stream: result.stream,
    tools,
  })

  // The server reads its own copy of the stream, so the answer is finished and stored even if the browser leaves
  return createUIMessageStreamResponse({ consumeSseStream: consumeStream, stream })
}

const createMessageId = createIdGenerator({ prefix: 'msg', size: 16 })

/** The skills offered to a user: the system skills, then the user's own unless a system skill has taken the name. */
async function findAvailableSkills(ownerEmail: string): Promise<SkillSummary[]> {
  const system = getSystemSkills()
  const names = new Set(system.map(s => s.name))
  const own = await nontransactional(async c => findSkillsByOwner(c, ownerEmail))
  return [...system, ...own.filter(s => !names.has(s.name))].map(({ name, description }) => ({ description, name }))
}

async function save(user: UserSession, chatId: string, messages: UIMessage[]): Promise<void> {
  await nontransactional(async c => saveMessages(c, chatId, user.email, messages))
}

// A stored result that no longer matches its schema must not make the whole chat unreadable
function withoutOutputSchemas(tools: ToolSet): ToolSet {
  return Object.fromEntries(Object.entries(tools).map(([name, t]) => [name, { ...t, outputSchema: undefined }])) as ToolSet
}

function hasContent(message: UIMessage): boolean {
  return message.parts.some(part => part.type !== 'step-start')
}

function refuse(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status })
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return undefined
  }
}

const baseSchema = { chatId: z.string().min(1), location: z.object({ lat: z.number(), lon: z.number() }) }

const bodySchema = z.union([
  z.strictObject({ ...baseSchema, message: z.string().trim().min(1) }),
  z.strictObject({ ...baseSchema, approvals: z.array(z.object({ approvalId: z.string(), approved: z.boolean() })).min(1) }),
])

type Body = z.infer<typeof bodySchema>
