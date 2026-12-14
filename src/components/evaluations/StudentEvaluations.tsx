import { ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { LoadError } from '@/components/sessions/LoadError'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { listStudentEvaluations, type Evaluation } from '@/services/evaluations'

import { formatEvaluationDate } from './evaluationAreas'
import { RadarChart } from './RadarChart'
import { ScoreTable } from './ScoreTable'

type StudentEvaluationsProps = {
  academyId: string
  studentId: string
  canCreate: boolean
}

// "Evaluaciones" section of the student page: the latest published
// evaluation against the one before it, and the full history.
export function StudentEvaluations({ academyId, studentId, canCreate }: StudentEvaluationsProps) {
  // undefined = loading.
  const [evaluations, setEvaluations] = useState<Evaluation[] | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    (isCurrent: () => boolean = () => true) => {
      listStudentEvaluations(academyId, studentId)
        .then((rows) => {
          if (isCurrent()) setEvaluations(rows)
        })
        .catch((err: unknown) => {
          if (isCurrent()) setError(toSpanishError(err))
        })
    },
    [academyId, studentId],
  )

  useEffect(() => {
    let cancelled = false
    load(() => !cancelled)
    return () => {
      cancelled = true
    }
  }, [load])

  function retry() {
    setError(null)
    load()
  }

  const published = evaluations?.filter((e) => e.isPublished) ?? []
  const [latest, previous] = published

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Evaluaciones</h2>
      {canCreate && (
        <Button asChild size="lg">
          <Link to={`/alumnos/${studentId}/evaluaciones/nueva`}>Nueva evaluación</Link>
        </Button>
      )}

      {error && <LoadError message={error} onRetry={retry} />}
      {!error && evaluations === undefined && <p className="text-muted-foreground">Cargando evaluaciones…</p>}
      {evaluations?.length === 0 && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no tiene evaluaciones.</p>}

      {latest && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Última publicada: {formatEvaluationDate(latest.evaluatedOn)}
              {previous && ` · comparada con la del ${formatEvaluationDate(previous.evaluatedOn)}`}
            </p>
            <RadarChart current={latest.scores} previous={previous?.scores ?? null} />
            <ScoreTable current={latest.scores} previous={previous?.scores ?? null} />
          </CardContent>
        </Card>
      )}

      {evaluations && evaluations.length > 0 && (
        <ul className="flex flex-col gap-2">
          {evaluations.map((evaluation) => (
            <li key={evaluation.id}>
              <Link
                to={`/alumnos/${studentId}/evaluaciones/${evaluation.id}`}
                className="flex min-h-14 items-center justify-between gap-3 rounded-lg border-2 px-4 py-3"
              >
                <span className="text-lg font-semibold">{formatEvaluationDate(evaluation.evaluatedOn)}</span>
                <span className="flex items-center gap-2">
                  <span className={evaluation.isPublished ? 'font-semibold' : 'rounded bg-muted px-2 py-1 text-sm font-semibold'}>
                    {evaluation.isPublished ? 'Publicada' : 'Borrador'}
                  </span>
                  <ChevronRight aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
