import { ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { LoadError } from '@/components/sessions/LoadError'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listStudentMatches, type Match } from '@/services/matches'

import { formatMatchDate, formatScore } from './matchFormat'
import { ResultBadge } from './MatchSummary'

type StudentMatchesProps = {
  academyId: string
  studentId: string
  canCreate: boolean
  // Where this student's pages live: "/alumnos/<id>" or "/mi-alumno/<id>".
  basePath: string
}

// "Partidos" section of the student page: win/loss record and the full log.
export function StudentMatches({ academyId, studentId, canCreate, basePath }: StudentMatchesProps) {
  // undefined = loading.
  const [matches, setMatches] = useState<Match[] | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    (isCurrent: () => boolean = () => true) => {
      listStudentMatches(academyId, studentId)
        .then((rows) => {
          if (isCurrent()) setMatches(rows)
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

  const won = matches?.filter((m) => m.result === 'won').length ?? 0
  const lost = (matches?.length ?? 0) - won

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Partidos</h2>
      {canCreate && (
        <Button asChild size="lg">
          <Link to={`${basePath}/partidos/nuevo`}>+ Registrar partido</Link>
        </Button>
      )}

      {error && <LoadError message={error} onRetry={retry} />}
      {!error && matches === undefined && <p className="text-muted-foreground">Cargando partidos…</p>}
      {matches?.length === 0 && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay partidos registrados.</p>}

      {matches && matches.length > 0 && (
        <>
          <p className="text-lg">
            <span className="font-bold">{won}</span> {won === 1 ? 'ganado' : 'ganados'} ·{' '}
            <span className="font-bold">{lost}</span> {lost === 1 ? 'perdido' : 'perdidos'}
          </p>
          <ul className="flex flex-col gap-2">
            {matches.map((match) => (
              <li key={match.id}>
                <Link
                  to={`${basePath}/partidos/${match.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-lg border-2 px-4 py-3"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-lg font-semibold">vs. {match.opponent}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {formatMatchDate(match.playedOn)} · {match.tournament ?? 'Amistoso'}
                      {match.recordedByFamily && ' · Registrado por la familia'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="flex flex-col items-end gap-1">
                      <ResultBadge result={match.result} />
                      <span className="text-sm font-semibold">{formatScore(match.sets, match.ending)}</span>
                    </span>
                    <ChevronRight aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
