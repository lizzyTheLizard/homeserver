import { getToolName } from 'ai'
import type { DynamicToolUIPart, ToolUIPart, UIMessage } from 'ai'
import type { ChatToolCallProps, ChatToolCallState } from '@/app/shared/_components/chat/ChatToolCall'

type ToolPart = ToolUIPart | DynamicToolUIPart

/** Turns a tool part into what the tool call component shows. */
export function toolCallProps(part: ToolPart, names: Map<string, string>): Pick<ChatToolCallProps, 'title' | 'state' | 'values' | 'error'> {
  const state = toolCallState(part)
  return {
    error: part.state === 'output-error' ? part.errorText : undefined,
    state,
    title: humanize(getToolName(part)),
    values: state === 'approval' ? toValues(part.input, names) : undefined,
  }
}

/** Names of the things earlier tool results listed, so that an approval can name them instead of only their id. */
export function namesById(messages: UIMessage[]): Map<string, string> {
  const names = new Map<string, string>()
  function collect(value: unknown): void {
    if (Array.isArray(value)) value.forEach(collect)
    if (typeof value !== 'object' || value === null) return
    const entry = new Map<string, unknown>(Object.entries(value))
    const id = entry.get('id')
    const name = ['name', 'subject', 'title', 'displayName'].map(key => entry.get(key)).find(n => typeof n === 'string' && n)
    if (typeof id === 'string' && typeof name === 'string') names.set(id, name)
    entry.forEach(collect)
  }
  for (const message of messages) for (const part of message.parts) if ('output' in part) collect(part.output)
  return names
}

function toolCallState(part: ToolPart): ChatToolCallState {
  switch (part.state) {
    case 'approval-requested':
      return 'approval'
    case 'approval-responded':
      return part.approval.approved ? 'running' : 'denied'
    case 'output-available':
      return 'done'
    case 'output-error':
      return 'failed'
    case 'output-denied':
      return 'denied'
    default:
      return 'running'
  }
}

function toValues(input: unknown, names: Map<string, string>): { label: string; value: string }[] {
  if (typeof input !== 'object' || input === null) return []
  return Object.entries(input).map(([key, value]) => ({ label: humanize(key), value: toText(value, names) }))
}

function toText(value: unknown, names: Map<string, string>): string {
  if (Array.isArray(value)) return value.map(v => toText(v, names)).join(', ')
  if (typeof value !== 'string') return JSON.stringify(value)
  const name = names.get(value)
  return name ? `${name} (${value})` : value
}

// Send_whatsapp_message and targetListId become "Send WhatsApp message" and "Target list id"
function humanize(name: string): string {
  const words = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace('whatsapp', 'WhatsApp')
    .replace('outlook', 'Outlook')
  return words.charAt(0).toUpperCase() + words.slice(1)
}
