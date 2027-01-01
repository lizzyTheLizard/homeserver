import type { UIMessage } from 'ai'
import { isToolUIPart } from 'ai'

/** Only the new message or the approval decisions are sent, the history is kept by the server. */
export function requestBody(chatId: string, messages: UIMessage[], location: { lat: number; lon: number }) {
  const last = messages.at(-1)
  if (last?.role === 'user') return { chatId, location, message: last.parts.map(part => (part.type === 'text' ? part.text : '')).join('') }
  const approvals = (last?.parts ?? []).flatMap(part =>
    isToolUIPart(part) && part.state === 'approval-responded' ? [{ approvalId: part.approval.id, approved: part.approval.approved }] : [],
  )
  return { approvals, chatId, location }
}
