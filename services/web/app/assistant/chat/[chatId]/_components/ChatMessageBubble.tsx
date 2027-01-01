import styles from './ChatMessageBubble.module.css'

export interface ChatMessageBubbleProps {
  role: 'user' | 'assistant'
  text: string
}

/** One message as plain text. */
export function ChatMessageBubble({ role, text }: ChatMessageBubbleProps) {
  return <div className={role === 'user' ? styles.user : styles.assistant}>{text}</div>
}
