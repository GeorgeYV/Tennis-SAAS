import type { Evaluation } from '@/services/evaluations'

import { ScoreTable } from './ScoreTable'
import { tagLabel } from './evaluationAreas'

// Read-only view of a published evaluation.
export function EvaluationSummary({ evaluation }: { evaluation: Evaluation }) {
  return (
    <div className="flex flex-col gap-5">
      <ScoreTable current={evaluation.scores} />
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground">A mejorar</h2>
        {evaluation.tags.length === 0 ? (
          <p className="text-lg">—</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {evaluation.tags.map((tag) => (
              <li key={tag} className="rounded-full border-2 px-3 py-1 text-sm font-semibold">
                {tagLabel(tag)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <TextRow label="Mayor fortaleza" value={evaluation.strength} />
      <TextRow label="Objetivo próximo mes" value={evaluation.nextGoal} />
    </div>
  )
}

function TextRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-muted-foreground">{label}</h2>
      <p className="text-lg whitespace-pre-line">{value || '—'}</p>
    </div>
  )
}
