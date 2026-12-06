'use client'
import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import actionTitleStyle from './ActionTitle.module.css'
import { createPortal } from 'react-dom'

function unsubscribe() {
  return undefined
}
function subscribe() {
  return unsubscribe
}

export function useActionTitle(): (content: ReactNode) => ReactNode {
  const container = useSyncExternalStore(
    subscribe,
    () => {
      const els = document.getElementsByClassName(actionTitleStyle.title)
      return els.length > 0 ? els[0] : undefined
    },
    () => undefined,
  )

  return (content: ReactNode) => {
    if (!container) return content
    return createPortal(content, container)
  }
}
