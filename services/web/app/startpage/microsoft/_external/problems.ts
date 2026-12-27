export type MicrosoftArea = 'mail' | 'tasks' | 'calendar'

export type MicrosoftProblemKind = 'unreadable' | 'unknownZone' | 'sync'

export interface MicrosoftProblem {
  id: string
  area: MicrosoftArea
  kind: MicrosoftProblemKind
  message: string
}

export interface ProblemTracker {
  area: MicrosoftArea
  list: () => MicrosoftProblem[]
  reportItem: (itemId: string, kind: 'unreadable' | 'unknownZone', message: string) => void
  reportSync: (error: unknown) => void
  clearItem: (itemId: string) => void
  clearItems: () => void
  clearSync: () => void
}

export function createProblemTracker(area: MicrosoftArea): ProblemTracker {
  const items = new Map<string, MicrosoftProblem[]>()
  let sync: MicrosoftProblem | undefined

  return {
    area,
    clearItem: itemId => {
      items.delete(itemId)
    },
    clearItems: () => {
      items.clear()
    },
    clearSync: () => {
      sync = undefined
    },
    list: () => [...(sync ? [sync] : []), ...[...items.values()].flat()],
    reportItem: (itemId, kind, message) => {
      const id = `${area}:${kind}:${itemId}`
      const others = (items.get(itemId) ?? []).filter(p => p.id !== id)
      items.set(itemId, [...others, { area, id, kind, message }])
    },
    reportSync: error => {
      sync = { area, id: `${area}:sync`, kind: 'sync', message: `Reading from Microsoft failed: ${describeError(error)}` }
    },
  }
}

// Leaves out item names and zone names, which outsiders can write (invitations, mail)
export function summarizeProblems(problems: MicrosoftProblem[]): string {
  const groups = new Map<string, MicrosoftProblem[]>()
  for (const problem of problems) {
    const key = `${problem.area}:${problem.kind}`
    groups.set(key, [...(groups.get(key) ?? []), problem])
  }
  return [...groups.values()].map(group => summarizeGroup(group)).join('; ')
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export const AREA_LABELS: Record<MicrosoftArea, string> = { calendar: 'Calendar', mail: 'Mail', tasks: 'Tasks' }

function summarizeGroup(group: MicrosoftProblem[]): string {
  const [{ area, kind, message }] = group
  const count = group.length === 1 ? '1 item' : `${group.length.toString()} items`
  if (kind === 'unreadable') return `${AREA_LABELS[area]}: ${count} could not be read`
  if (kind === 'unknownZone') return `${AREA_LABELS[area]}: ${count} with an unknown time zone, shown as UTC`
  return `${AREA_LABELS[area]}: ${message}`
}
