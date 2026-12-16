import { useCallback, useEffect, useState } from 'react'

import { useSession } from '@/app/useSession'
import { findCourtName } from '@/components/groups/groupFormat'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadError } from '@/components/sessions/LoadError'
import { formatSessionDate } from '@/components/sessions/sessionFormat'
import { useSessionOptions } from '@/components/sessions/useSessionOptions'
import { toSpanishError } from '@/lib/errorMessage'
import { cn } from '@/lib/utils'
import { listAttendance, type AttendanceStatus } from '@/services/attendance'
import { listDrills, type Drill } from '@/services/drills'
import { getSession, type TrainingSession } from '@/services/sessions'
import { listStudentNames, type StudentName } from '@/services/students'

import { AttendanceList } from './AttendanceList'
import { DayPlan } from './DayPlan'
import { FinishClass } from './FinishClass'

type Loaded = {
  session: TrainingSession | null
  students: StudentName[]
  attendance: Map<string, AttendanceStatus>
  drills: Drill[]
}

type Tab = 'attendance' | 'plan'

// Active class: attendance and the plan of the day, in two tabs.
export function ClassView({ sessionId }: { sessionId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const { options, error: optionsError, retry: retryOptions } = useSessionOptions(academyId)
  const [data, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [tab, setTab] = useState<Tab>('attendance')
  const [progress, setProgress] = useState({ unmarked: 0, busy: false })
  const onProgress = useCallback((unmarked: number, busy: boolean) => setProgress({ unmarked, busy }), [])

  useEffect(() => {
    let cancelled = false
    Promise.all([getSession(academyId, sessionId), listStudentNames(academyId), listAttendance(sessionId), listDrills(academyId)])
      .then(([session, students, attendance, drills]) => {
        if (cancelled) return
        setData({ session, students, attendance, drills })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, sessionId, attempt])

  if (error) return <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />
  if (optionsError) return <LoadError message={optionsError} onRetry={retryOptions} />
  if (!data || !options) return <p className="text-muted-foreground">Cargando clase…</p>
  if (!data.session) return <p className="rounded-lg border-2 p-4">No encontramos esta clase.</p>

  const session = data.session
  const group = options.groups.find((g) => g.id === session.groupId)
  // Current members of the group, plus anyone already marked in this class.
  const memberIds = new Set(group?.studentIds ?? [])
  const roster = data.students.filter(
    (s) => (memberIds.has(s.id) && s.isActive) || data.attendance.has(s.id),
  )
  const court = findCourtName(options.courts, session.courtId)

  return (
    <>
      <PageHeader
        title={group?.name ?? 'Clase'}
        description={[formatSessionDate(session.date), `${session.startTime}–${session.endTime}`, court].filter(Boolean).join(' · ')}
      />
      <div role="tablist" aria-label="Vista de la clase" className="mb-4 grid grid-cols-2 gap-2 rounded-lg border-2 p-1">
        <TabButton selected={tab === 'attendance'} onClick={() => setTab('attendance')}>
          Asistencia
        </TabButton>
        <TabButton selected={tab === 'plan'} onClick={() => setTab('plan')}>
          Plan del día
        </TabButton>
      </div>
      {/* Both tabs stay mounted so marks are not lost when switching. */}
      <div hidden={tab !== 'attendance'}>
        <AttendanceList academyId={academyId} sessionId={session.id} students={roster} initial={data.attendance} onProgress={onProgress} />
      </div>
      <div hidden={tab !== 'plan'}>
        <DayPlan session={session} drills={data.drills} />
      </div>
      <FinishClass unmarked={progress.unmarked} busy={progress.busy} />
    </>
  )
}

function TabButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={cn(
        'flex min-h-12 items-center justify-center rounded-md text-base font-bold',
        selected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
      )}
    >
      {children}
    </button>
  )
}
