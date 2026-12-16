import { useCallback, useEffect, useRef, useState } from 'react'

import { useSession } from '@/app/useSession'
import { PageHeader } from '@/components/layout/PageHeader'
import { StudentMatches } from '@/components/matches/StudentMatches'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listStudentEvaluations, type Evaluation } from '@/services/evaluations'
import { listMyStudents, type MyStudent } from '@/services/family'
import { getFeedVisit, listSharedNotes, markFeedSeen, type SharedNote } from '@/services/familyFeed'
import { listMyAttendance, listMySchedules, type MyAttendanceMark, type MyScheduleSlot } from '@/services/familyPortal'
import { listStudentVideos, type StudentVideo } from '@/services/videos'

import { MyStudentAttendance } from './MyStudentAttendance'
import { MyStudentEvaluations } from './MyStudentEvaluations'
import { MyStudentNotes } from './MyStudentNotes'
import { MyStudentSchedule } from './MyStudentSchedule'
import { MyStudentVideos } from './MyStudentVideos'

type Feed = {
  evaluations: Evaluation[]
  notes: SharedNote[]
  videos: StudentVideo[]
  previousVisit: string | null
  loadStartedAt: string // marked as seen once the whole page is on screen
}

type Data = {
  student: MyStudent | null
  slots: MyScheduleSlot[]
  marks: MyAttendanceMark[]
  // Progress is loaded on its own: if it fails, schedule and attendance still show.
  feed: Feed | null
  feedError: string | null
}

async function loadFeed(academyId: string, studentId: string): Promise<Feed> {
  const visit = await getFeedVisit(studentId)
  const [evaluations, notes, videos] = await Promise.all([
    listStudentEvaluations(academyId, studentId),
    listSharedNotes(academyId, studentId),
    listStudentVideos(academyId, studentId),
  ])
  return {
    // The database only returns published ones to families; filter anyway.
    evaluations: evaluations.filter((e) => e.isPublished),
    notes,
    videos,
    previousVisit: visit.previousVisit,
    loadStartedAt: visit.loadStartedAt,
  }
}

async function loadData(academyId: string, studentId: string): Promise<Data> {
  const students = await listMyStudents()
  const student = students.find((s) => s.id === studentId) ?? null
  // Not linked: show the "not found" message, without loading the rest.
  if (!student) return { student, slots: [], marks: [], feed: null, feedError: null }

  const [slots, marks, feedResult] = await Promise.all([
    listMySchedules(),
    listMyAttendance(studentId),
    loadFeed(academyId, studentId).then(
      (feed) => ({ feed, feedError: null }),
      (err: unknown) => ({ feed: null, feedError: toSpanishError(err) }),
    ),
  ])
  return { student, slots: slots.filter((slot) => slot.studentId === studentId), marks, ...feedResult }
}

// Called only for a load that reached the screen: everything up to
// loadStartedAt was shown. If it fails, the items just stay "Nuevo" until the
// next visit, which is not worth an error.
function acknowledge(studentId: string, data: Data) {
  if (data.feed) markFeedSeen(studentId, data.feed.loadStartedAt).catch(() => undefined)
}

// Family view of one linked student: schedule, attendance and progress.
export function MyStudentDetail({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoadError(null)
    try {
      const result = await loadData(academyId, studentId)
      if (loadId === latestLoad.current) {
        setData(result)
        acknowledge(studentId, result)
      }
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [academyId, studentId])

  useEffect(() => {
    const loads = latestLoad
    const loadId = ++loads.current
    loadData(academyId, studentId)
      .then((result) => {
        if (loadId === latestLoad.current) {
          setData(result)
          acknowledge(studentId, result)
        }
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
    // Leaving the page cancels any pending load (and so its "seen" mark).
    return () => {
      loads.current++
    }
  }, [academyId, studentId])

  if (loadError) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
        <p className="font-semibold text-destructive">No se pudieron cargar los datos. {loadError}</p>
        <Button variant="outline" onClick={() => void reload()}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (data === null) return <p className="text-muted-foreground">Cargando…</p>
  if (data.student === null) return <p className="rounded-lg border-2 p-4">No encontramos este alumno en tu cuenta.</p>

  const { student, slots, marks, feed, feedError } = data
  return (
    <>
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={student.isActive ? (student.level ?? undefined) : 'De baja en la academia'}
      />
      {/* Progress (where the "Nuevo" badges are) comes first, then matches, schedule and attendance. */}
      {feedError && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">No se pudo cargar el progreso. {feedError}</p>
          <Button variant="outline" onClick={() => void reload()}>
            Reintentar
          </Button>
        </div>
      )}
      {feed && (
        <div className="[&>section:first-child]:mt-0">
          <MyStudentEvaluations evaluations={feed.evaluations} previousVisit={feed.previousVisit} />
          <MyStudentNotes notes={feed.notes} previousVisit={feed.previousVisit} />
          <MyStudentVideos studentId={studentId} videos={feed.videos} previousVisit={feed.previousVisit} />
        </div>
      )}
      <StudentMatches academyId={academyId} studentId={studentId} canCreate={student.isActive} basePath={`/mi-alumno/${studentId}`} />
      <MyStudentSchedule slots={slots} />
      <MyStudentAttendance marks={marks} />
    </>
  )
}
