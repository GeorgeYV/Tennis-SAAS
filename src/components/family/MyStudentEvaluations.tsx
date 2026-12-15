import { EvaluationSummary } from '@/components/evaluations/EvaluationSummary'
import { RadarChart } from '@/components/evaluations/RadarChart'
import { formatEvaluationDate } from '@/components/evaluations/evaluationAreas'
import { Card, CardContent } from '@/components/ui/card'
import type { Evaluation } from '@/services/evaluations'
import { isNew } from '@/services/familyFeed'

import { NewBadge } from './NewBadge'

type MyStudentEvaluationsProps = {
  evaluations: Evaluation[] // published only, newest first
  previousVisit: string | null
}

// Published evaluations: the latest one against the one before it, then the
// older ones, each opened on demand.
export function MyStudentEvaluations({ evaluations, previousVisit }: MyStudentEvaluationsProps) {
  const [latest, previous, ...older] = evaluations

  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">Evaluaciones</h2>
      {!latest && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay evaluaciones publicadas.</p>}
      {latest && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Última: {formatEvaluationDate(latest.evaluatedOn)}
                {previous && ` · comparada con la del ${formatEvaluationDate(previous.evaluatedOn)}`}
              </p>
              {isNew(latest.publishedAt, previousVisit) && <NewBadge />}
            </div>
            <RadarChart current={latest.scores} previous={previous?.scores ?? null} />
            <EvaluationSummary evaluation={latest} />
          </CardContent>
        </Card>
      )}
      {[previous, ...older]
        .filter((evaluation): evaluation is Evaluation => evaluation !== undefined)
        .map((evaluation) => (
          <details key={evaluation.id} className="rounded-lg border-2 p-4">
            <summary className="flex min-h-10 cursor-pointer items-center justify-between gap-2 text-lg font-semibold">
              {formatEvaluationDate(evaluation.evaluatedOn)}
              {isNew(evaluation.publishedAt, previousVisit) && <NewBadge />}
            </summary>
            <div className="mt-4">
              <EvaluationSummary evaluation={evaluation} />
            </div>
          </details>
        ))}
    </section>
  )
}
