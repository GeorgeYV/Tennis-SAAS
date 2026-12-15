import { useCallback, useEffect, useRef, useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listMyStudents, type MyStudent } from '@/services/family'
import { listMyAttendance, listMySchedules, type MyAttendanceMark, type MyScheduleSlot } from '@/services/familyPortal'

import { MyStudentAttendance } from './MyStudentAttendance'
import { MyStudentSchedule } from './MyStudentSchedule'

type Data = { student: MyStudent | null; slots: MyScheduleSlot[]; marks: MyAttendanceMark[] }

async function loadData(studentId: string): Promise<Data> {
  const [students, slots, marks] = await Promise.all([listMyStudents(), listMySchedules(), listMyAttendance(studentId)])
  return {
    student: students.find((s) => s.id === studentId) ?? null,
    slots: slots.filter((slot) => slot.studentId === studentId),
    marks,
  }
}

// Family view of one linked student: weekly schedule and attendance.
export function MyStudentDetail({ studentId }: { studentId: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoadError(null)
    try {
      const result = await loadData(studentId)
      if (loadId === latestLoad.current) setData(result)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [studentId])

  useEffect(() => {
    const loadId = ++latestLoad.current
    loadData(studentId)
      .then((result) => {
        if (loadId === latestLoad.current) setData(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [studentId])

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

  const { student, slots, marks } = data
  return (
    <>
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={student.isActive ? (student.level ?? undefined) : 'De baja en la academia'}
      />
      <MyStudentSchedule slots={slots} />
      <MyStudentAttendance marks={marks} />
    </>
  )
}
