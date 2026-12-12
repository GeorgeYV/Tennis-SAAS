import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { todayIsoDate } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listSessions, type TrainingSession } from '@/services/sessions'

import { LoadError } from './LoadError'
import { SessionListItem } from './SessionListItem'
import { useSessionOptions } from './useSessionOptions'

type When = 'upcoming' | 'past'

// Planned sessions: upcoming ones first, with a switch to see past ones.
export function SessionsList() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const { options, error: optionsError, retry: retryOptions } = useSessionOptions(academyId)
  const [when, setWhen] = useState<When>('upcoming')
  const [sessions, setSessions] = useState<TrainingSession[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listSessions(academyId, when, todayIsoDate())
      .then((rows) => {
        if (cancelled) return
        setSessions(rows)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, when, attempt])

  function switchTo(next: When) {
    if (next === when) return
    setSessions(null)
    setError(null)
    setWhen(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <Button asChild size="lg">
        <Link to="/entrenamientos/sesiones/nueva">
          <Plus aria-hidden /> Nueva sesión
        </Link>
      </Button>

      <div role="group" aria-label="Qué sesiones ver" className="grid grid-cols-2 gap-2">
        <Button variant={when === 'upcoming' ? 'default' : 'outline'} aria-pressed={when === 'upcoming'} onClick={() => switchTo('upcoming')}>
          Próximas
        </Button>
        <Button variant={when === 'past' ? 'default' : 'outline'} aria-pressed={when === 'past'} onClick={() => switchTo('past')}>
          Anteriores
        </Button>
      </div>

      {optionsError && <LoadError message={`No se pudieron cargar los grupos. ${optionsError}`} onRetry={retryOptions} />}
      {error && <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {sessions === null && !error && <p className="text-muted-foreground">Cargando sesiones…</p>}
      {sessions?.length === 0 && (
        <p className="text-muted-foreground">
          {when === 'upcoming' ? 'No hay sesiones planificadas. Crea la primera.' : 'No hay sesiones anteriores.'}
        </p>
      )}
      {sessions && sessions.length > 0 && (
        <ul className="flex flex-col gap-3">
          {sessions.map((session) => (
            <SessionListItem key={session.id} session={session} options={options} />
          ))}
        </ul>
      )}
    </div>
  )
}
