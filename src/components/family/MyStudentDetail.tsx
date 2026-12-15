import { useCallback, useEffect, useRef, useState } from 'react'

import { useSession } from '@/app/useSession'
import { PageHeader } from '@/components/layout/PageHeader'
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

type Data = {
  student: MyStudent | null
  slots: MyScheduleSlot[]
  marks: MyAttendanceMark[]
  evaluations: Evaluation[]
  notes: SharedNote[]
  videos: StudentVideo[]
  previousVisit: string | null
}

async function loadData(academyId: string, studentId: string): Promise<Data> {
  const students = await listMyStudents()
  const student = students.find((s) => s.id === studentId) ?? null
  // Not linked: show the "not found" message, without loading the rest.
  if (!student) return { student, slots: [], marks: [], evaluations: [], notes: [], videos: [], previousVisit: null }

  const visit = await getFeedVisit(studentId)
  const [slots, marks, evaluations, notes, videos] = await Promise.all([
    listMySchedules(),
    listMyAttendance(studentId),
    listStudentEvaluations(academyId, studentId),
    listSharedNotes(academyId, studentId),
    listStudentVideos(academyId, studentId),
  ])
  // Everything up to loadStartedAt is now on screen. If this fails, the items
  // just stay "Nuevo" until the next visit: not worth an error.
  await markFeedSeen(studentId, visit.loadStartedAt).catch(() => undefined)
  return {
    student,
    slots: slots.filter((slot) => slot.studentId === studentId),
    marks,
    // The database only returns published ones to families; filter anyway.
    evaluations: evaluations.filter((e) => e.isPublished),
    notes,
    videos,
    previousVisit: visit.previousVisit,
  }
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
      if (loadId === latestLoad.current) setData(result)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [academyId, studentId])

  useEffect(() => {
    const loadId = ++latestLoad.current
    loadData(academyId, studentId)
      .then((result) => {
        if (loadId === latestLoad.current) setData(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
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

  const { student, slots, marks, evaluations, notes, videos, previousVisit } = data
  return (
    <>
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={student.isActive ? (student.level ?? undefined) : 'De baja en la academia'}
      />
      <MyStudentSchedule slots={slots} />
      <MyStudentEvaluations evaluations={evaluations} previousVisit={previousVisit} />
      <MyStudentNotes notes={notes} previousVisit={previousVisit} />
      <MyStudentVideos studentId={studentId} videos={videos} previousVisit={previousVisit} />
      <MyStudentAttendance marks={marks} />
    </>
  )
}
