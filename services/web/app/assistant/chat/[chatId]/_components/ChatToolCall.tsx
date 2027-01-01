import { getToolName } from 'ai'
import type { DynamicToolUIPart, ToolUIPart } from 'ai'
import { Button } from '@/app/shared/_components/form/Button'
import styles from './ChatToolCall.module.css'

export interface ChatToolCallProps {
  part: ToolPart
  /** Names by id, so that an approval can name things instead of only their id */
  names: Map<string, string>
  onApprove?: () => void
  onDeny?: () => void
}

type ToolPart = ToolUIPart | DynamicToolUIPart

type ChatToolCallState = 'running' | 'approval' | 'done' | 'failed' | 'denied'

const STATE_LABELS: Record<ChatToolCallState, string> = {
  approval: 'Waiting for your approval',
  denied: 'Denied',
  done: 'Done',
  failed: 'Failed',
  running: 'Running…',
}

/** One tool call of the assistant. While it waits for approval it shows its values and the two choices. */
export function ChatToolCall({ part, names, onApprove, onDeny }: ChatToolCallProps) {
  const { title, state, values = [], error } = toolCallProps(part, names)
  return (
    <div className={`${styles.call} ${styles[state]}`}>
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        <span className={styles.state}>{STATE_LABELS[state]}</span>
      </div>
      {values.length > 0 && (
        <dl className={styles.values}>
          {values.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {error && <div className={styles.error}>{error}</div>}
      {state === 'approval' && (
        <div className={styles.buttons}>
          <Button type="button" onClick={onApprove}>
            Approve
          </Button>
          <Button type="button" onClick={onDeny}>
            Deny
          </Button>
        </div>
      )}
    </div>
  )
}

/** Turns a tool part into what the tool call component shows. */
function toolCallProps(part: ToolPart, names: Map<string, string>) {
  const state = toolCallState(part)
  return {
    error: part.state === 'output-error' ? part.errorText : undefined,
    state,
    title: humanize(getToolName(part)),
    values: state === 'approval' ? toValues(part.input, names) : undefined,
  }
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
