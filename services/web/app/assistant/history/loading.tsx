import { ActionTitle } from '@/app/shared/_components/ActionTitle'
import { LoadingSpinner } from '@/app/shared/_components/LoadingSpinner'

export default function Loading() {
  return (
    <main>
      <ActionTitle>
        <h1>History</h1>
      </ActionTitle>
      <LoadingSpinner text="Loading history…" />
    </main>
  )
}
