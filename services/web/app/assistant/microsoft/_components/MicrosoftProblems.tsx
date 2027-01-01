import { AREA_LABELS } from '@/app/assistant/_external/microsoft-problems'
import type { MicrosoftProblem } from '@/app/assistant/_external/microsoft-problems'
import styles from './MicrosoftProblems.module.css'

export function MicrosoftProblems({ problems }: { problems: MicrosoftProblem[] }) {
  if (problems.length === 0) return null
  return (
    <div className={styles.problems} role="alert">
      <strong>Problems with your Microsoft data</strong>
      <ul>
        {problems.map(problem => (
          <li key={`${problem.area}:${problem.kind}:${problem.itemId ?? ''}`}>
            {AREA_LABELS[problem.area]}: {problem.message}
          </li>
        ))}
      </ul>
    </div>
  )
}
