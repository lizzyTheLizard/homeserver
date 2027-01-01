import { getToolName, isToolUIPart } from 'ai'
import type { UIMessage } from 'ai'
import type { Message } from '../../_data/Message'

export interface ApprovalDecision {
  approvalId: string
  approved: boolean
}

export function toUIMessages(messages: Message[]): UIMessage[] {
  // Messages are only ever stored from UIMessages; the endpoint validates them before the model gets them
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return messages as UIMessage[]
}

/**
 * Applies the user's decisions to the pending tool calls of the last message. Only the decision is taken over,
 * the call stays as the model proposed it. Returns undefined unless the decisions match the pending calls exactly.
 */
export function applyApprovals(messages: UIMessage[], decisions: ApprovalDecision[]): UIMessage[] | undefined {
  const last = messages.at(-1)
  if (!last) return undefined
  const open = new Map(decisions.map(d => [d.approvalId, d.approved]))
  if (open.size !== decisions.length) return undefined
  let complete = true
  const parts = last.parts.map(part => {
    if (!isToolUIPart(part) || part.state !== 'approval-requested') return part
    const approved = open.get(part.approval.id)
    if (approved === undefined) complete = false
    if (approved === undefined) return part
    open.delete(part.approval.id)
    return { ...part, approval: { ...part.approval, approved }, state: 'approval-responded' as const }
  })
  if (!complete || open.size > 0 || decisions.length === 0) return undefined
  return [...messages.slice(0, -1), { ...last, parts }]
}

/**
 * Denies the calls still waiting for the user, who sent a new message instead of deciding. Calls of the same answer
 * that were decided but not yet sent are denied too. Without a pending approval nothing changes.
 */
export function denyPendingApprovals(messages: UIMessage[]): UIMessage[] {
  const last = messages.at(-1)
  if (!last?.parts.some(part => isToolUIPart(part) && part.state === 'approval-requested')) return messages
  const reason = 'Not approved: the user sent a new message instead.'
  const parts = last.parts.map(part => {
    if (!isToolUIPart(part) || (part.state !== 'approval-requested' && part.state !== 'approval-responded')) return part
    return { ...part, approval: { ...part.approval, approved: false as const, reason }, state: 'output-denied' as const }
  })
  return [...messages.slice(0, -1), { ...last, parts }]
}

/**
 * Marks tool calls that never got a result, for example because the server stopped, as failed. The model
 * provider refuses a history with unanswered calls, and running them later could execute a change twice.
 */
export function closeInterruptedCalls(messages: UIMessage[]): UIMessage[] {
  return messages.map(message => ({
    ...message,
    parts: message.parts.map(part => {
      if (!isToolUIPart(part)) return part
      if (part.state !== 'input-streaming' && part.state !== 'input-available' && part.state !== 'approval-responded') return part
      const errorText = `The call of ${getToolName(part)} was interrupted, it is unknown whether it was executed.`
      return { ...part, approval: undefined, errorText, input: part.input ?? {}, state: 'output-error' as const }
    }),
  }))
}
