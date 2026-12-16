import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { findCourtName } from '@/components/groups/groupFormat'
import { LoadError } from '@/components/sessions/LoadError'
import { formatSessionDate } from '@/components/sessions/sessionFormat'
import { useSessionOptions } from '@/components/sessions/useSessionOptions'
import { todayIsoDate } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { countMarksBySession } from '@/services/attendance'
import { createSession, findSessionAt, listSessionsOn, type TrainingSession } from '@/services/sessions'

import { ClassCard } from './ClassCard'
import { buildTodayClasses, type TodayClass } from './buildTodayClasses'
import { classPhases, currentTime } from './classPhase'

// Today's classes from planned sessions and the groups' weekly schedules.
// Coaches see their own classes first, with a switch to see all of them.
export function TodayClasses() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const navigate = useNavigate()
  const [today, setToday] = useState(() => todayIsoDate())
  const { options, error: optionsError, retry: retryOptions } = useSessionOptions(academyId)
  // Kept with its date, so a list from yesterday is never shown as today's.
  const [loaded, setLoaded] = useState<{ date: string; rows: TrainingSession[]; marks: Map<string, number> } | null>(null)
  const sessions = loaded?.date === today ? loaded.rows : null
  // Current HH:MM, so the class in progress is highlighted as time passes.
  const [now, setNow] = useState(() => currentTime())
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [startingKey, setStartingKey] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)

  // A phone left on this screen overnight shows the new day when it wakes up,
  // and an open screen moves to the new day within a minute of midnight.
  useEffect(() => {
    function refreshDate() {
      const now = todayIsoDate()
      setToday((prev) => (prev === now ? prev : now))
      setNow(currentTime())
    }
    const timer = window.setInterval(refreshDate, 60_000)
    document.addEventListener('visibilitychange', refreshDate)
    window.addEventListener('focus', refreshDate)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshDate)
      window.removeEventListener('focus', refreshDate)
    }
  }, [])

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listSessionsOn(academyId, today)
      .then(async (rows) => ({ rows, marks: await countMarksBySession(rows.map((row) => row.id)) }))
      .then(({ rows, marks }) => {
        if (cancelled) return
        setLoaded({ date: today, rows, marks })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, today, attempt])

  if (optionsError) return <LoadError message={optionsError} onRetry={retryOptions} />
  if (error) return <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />
  if (!options || !sessions || !membership) return <p className="text-muted-foreground">Cargando clases de hoy…</p>

  const all = buildTodayClasses(options.groups, sessions, today)
  const isCoach = membership.role === 'coach'
  const mine = all.filter((c) => c.coachMembershipId === membership.id)
  const visible = isCoach && !showAll ? mine : all
  const phases = classPhases(visible, now)
  const groupSize = new Map(options.groups.map((g) => [g.id, g.studentIds.length]))

  // Opens the class, creating its session first if it only had a slot.
  async function start(item: TodayClass) {
    if (!academyId) return
    setStartError(null)
    // The page may have stayed open past midnight: reload today's classes.
    const now = todayIsoDate()
    if (now !== today) {
      setToday(now)
      return
    }
    if (item.session) {
      navigate(`/clase/${item.session.id}`)
      return
    }
    setStartingKey(item.key)
    try {
      const court = options?.courts.find((c) => c.id === item.courtId)
      const values = {
        groupId: item.groupId,
        date: today,
        startTime: item.startTime,
        endTime: item.endTime,
        courtId: court?.isActive ? court.id : null,
        coachMembershipId: item.coachMembershipId,
      }
      let session: TrainingSession | null
      try {
        session = await createSession(academyId, crypto.randomUUID(), values)
      } catch (err) {
        // Someone else (or an earlier attempt) already created this class.
        session = await findSessionAt(academyId, item.groupId, today, item.startTime)
        if (!session) throw err
      }
      navigate(`/clase/${session.id}`)
    } catch (err) {
      setStartError(toSpanishError(err))
      setStartingKey(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg font-semibold">{formatSessionDate(today)}</p>
      {startError && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {startError}
        </p>
      )}
      {visible.length === 0 && (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">
          {isCoach && !showAll ? 'No tienes clases asignadas hoy.' : 'No hay clases hoy.'}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {visible.map((item) => (
          <ClassCard
            key={item.key}
            item={item}
            courtName={findCourtName(options.courts, item.courtId)}
            phase={phases.get(item.key) ?? 'later'}
            now={now}
            marked={(item.session && loaded?.marks.get(item.session.id)) || 0}
            total={groupSize.get(item.groupId) ?? 0}
            busy={startingKey !== null}
            onStart={() => void start(item)}
          />
        ))}
      </ul>
      {isCoach && all.length > mine.length && (
        <Button variant="ghost" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Ver solo mis clases' : `Ver todas las clases de hoy (${all.length})`}
        </Button>
      )}
    </div>
  )
}
