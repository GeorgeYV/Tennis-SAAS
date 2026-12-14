import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { setAttendance, type AttendanceStatus } from '@/services/attendance'
import type { Student } from '@/services/students'

import { AttendanceRow } from './AttendanceRow'

type AttendanceListProps = {
  sessionId: string
  students: Student[]
  initial: Map<string, AttendanceStatus>
}

// Each tap is saved at once. The screen updates first and goes back to the
// previous mark if the save fails.
export function AttendanceList({ sessionId, students, initial }: AttendanceListProps) {
  const [marks, setMarks] = useState(() => new Map(initial))
  const [saving, setSaving] = useState<Set<string>>(() => new Set())
  const [error, setError] = useState<string | null>(null)

  async function mark(studentId: string, status: AttendanceStatus) {
    const previous = marks.get(studentId)
    if (previous === status) return
    setError(null)
    setMarks((prev) => new Map(prev).set(studentId, status))
    setSaving((prev) => new Set(prev).add(studentId))
    try {
      await setAttendance(sessionId, studentId, status)
    } catch (err) {
      setMarks((prev) => {
        const next = new Map(prev)
        if (previous) next.set(studentId, previous)
        else next.delete(studentId)
        return next
      })
      setError(toSpanishError(err))
    } finally {
      setSaving((prev) => {
        const next = new Set(prev)
        next.delete(studentId)
        return next
      })
    }
  }

  const unmarked = students.filter((s) => !marks.has(s.id))
  const count = (status: AttendanceStatus) => students.filter((s) => marks.get(s.id) === status).length

  if (students.length === 0) {
    return <p className="rounded-lg border-2 p-4 text-muted-foreground">Este grupo no tiene alumnos. Añádelos en Alumnos &gt; Grupos.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-semibold" aria-live="polite">
        Presentes {count('present')} · Ausentes {count('absent')} · Justificados {count('excused')}
        {unmarked.length > 0 ? ` · Sin marcar ${unmarked.length}` : ''}
      </p>
      {unmarked.length > 0 && (
        <Button variant="outline" onClick={() => unmarked.forEach((s) => void mark(s.id, 'present'))}>
          Marcar los {unmarked.length} sin marcar como presentes
        </Button>
      )}
      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {students.map((student) => (
          <AttendanceRow
            key={student.id}
            student={student}
            status={marks.get(student.id)}
            saving={saving.has(student.id)}
            onChange={(status) => void mark(student.id, status)}
          />
        ))}
      </ul>
    </div>
  )
}
