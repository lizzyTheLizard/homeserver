'use client'

import { useEffect, useRef } from 'react'
import { Icon } from '@/app/shared/_components/Icon'
import styles from './ChatInput.module.css'

export interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
  placeholder?: string
}

/** A multi-line chat input: Enter sends, Enter with Shift, Ctrl or Cmd inserts a line break. */
export function ChatInput({ value, onChange, onSubmit, disabled = false, placeholder = 'Ask me anything…' }: ChatInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const canSend = !disabled && value.trim().length > 0

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${String(el.scrollHeight)}px`
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [value])

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    if (canSend) onSubmit()
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      const el = e.currentTarget
      el.setRangeText('\n', el.selectionStart, el.selectionEnd, 'end')
      onChange(el.value)
    } else if (canSend) {
      onSubmit()
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={e => {
          onChange(e.target.value)
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className={styles.input}
      />
      <button type="submit" disabled={!canSend} className={styles.send} aria-label="Send" title="Send">
        <Icon name="send" className={styles.icon} />
      </button>
    </form>
  )
}
