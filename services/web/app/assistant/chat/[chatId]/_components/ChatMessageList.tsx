'use client'

import { useEffect, useRef } from 'react'
import styles from './ChatMessageList.module.css'

export interface ChatMessageListProps {
  children: React.ReactNode
  /** Shown in place of the messages while there are none */
  placeholder?: string
  /** Whether an answer is being produced */
  working?: boolean
  error?: string
  /** A new value scrolls to the end, even if the user had scrolled up */
  followKey?: number | string
}

/** The scrolling area of a chat. It follows new content as long as the user is at its end. */
export function ChatMessageList({ children, placeholder, working, error, followKey }: ChatMessageListProps) {
  const ref = useRef<HTMLDivElement>(null)
  const atEndRef = useRef(true)

  useEffect(() => {
    atEndRef.current = true
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [followKey])

  useEffect(() => {
    const el = ref.current
    if (el && atEndRef.current) el.scrollTop = el.scrollHeight
  })

  function handleScroll(e: React.UIEvent<HTMLDivElement>) {
    const el = e.currentTarget
    atEndRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
  }

  return (
    <div ref={ref} className={styles.list} onScroll={handleScroll}>
      {placeholder && <p className={styles.placeholder}>{placeholder}</p>}
      {children}
      {working && (
        <div className={styles.working} role="status" aria-label="Working…">
          <span className={styles.dot} />
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
      )}
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
