import { AREA_LABELS } from '../_external/problems'
import type { MicrosoftProblem } from '../_external/problems'
import styles from './MicrosoftProblems.module.css'

export function MicrosoftProblems({ problems }: { problems: MicrosoftProblem[] }) {
  if (problems.length === 0) return null
  return (
    <div className={styles.problems} role="alert">
      <strong>Problems with your Microsoft data</strong>
      <ul>
        {problems.map(problem => (
          <li key={problem.id}>
            {AREA_LABELS[problem.area]}: {problem.message}
          </li>
        ))}
      </ul>
    </div>
  )
}
