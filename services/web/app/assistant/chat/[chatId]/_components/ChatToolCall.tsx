import { Button } from '@/app/shared/_components/form/Button'
import styles from './ChatToolCall.module.css'

export type ChatToolCallState = 'running' | 'approval' | 'done' | 'failed' | 'denied'

export interface ChatToolCallProps {
  title: string
  state: ChatToolCallState
  values?: { label: string; value: string }[]
  error?: string
  onApprove?: () => void
  onDeny?: () => void
}

const STATE_LABELS: Record<ChatToolCallState, string> = {
  approval: 'Waiting for your approval',
  denied: 'Denied',
  done: 'Done',
  failed: 'Failed',
  running: 'Running…',
}

/** One tool call of the assistant. While it waits for approval it shows its values and the two choices. */
export function ChatToolCall({ title, state, values = [], error, onApprove, onDeny }: ChatToolCallProps) {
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
