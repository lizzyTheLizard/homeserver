import { createContext, useContext, useState } from 'react'
import { v4 as randomUUID } from 'uuid'

export interface SidebarContextValue {
  open: (id: string) => void
  close: () => void
  isOpen: (id: string) => boolean
}

export const SidebarContext = createContext<SidebarContextValue | null>(null)

export function useSidebar(): [string, () => void] {
  // oxlint-disable-next-line react/hook-use-state -- the id is stable and never updated
  const [sidebarId] = useState(randomUUID())
  const sidebarContext = useContext(SidebarContext)
  if (!sidebarContext) throw new Error('useSidebar must be used within a SidebarProvider')
  const sidebar = sidebarContext
  function openSidebar() {
    sidebar.open(sidebarId)
  }
  return [sidebarId, openSidebar]
}
