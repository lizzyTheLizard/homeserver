import { useCallback, useState } from 'react'

type ListState<T> = [T[], (result: T) => void, (id: string) => void, (change: (items: T[]) => T[]) => void]

export function useListState<T extends { id: string }>(initialItems: T[]): ListState<T> {
  const [items, setItems] = useState<T[]>(initialItems)
  const add = useCallback((result: T) => {
    setItems(prev => {
      const existingIdx = prev.findIndex(a => a.id === result.id)
      if (existingIdx === -1) return [...prev, result]
      return [...prev.slice(0, existingIdx), result, ...prev.slice(existingIdx + 1)]
    })
  }, [])
  const remove = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])
  const modify = useCallback((change: (items: T[]) => T[]) => {
    setItems(prev => change(prev))
  }, [])
  return [items, add, remove, modify]
}
