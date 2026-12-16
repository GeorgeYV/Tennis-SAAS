import { useEffect, useRef, useState } from 'react'

import { NoteForm } from '@/components/notes/NoteForm'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listAttendance, setAttendance, type AttendanceStatus } from '@/services/attendance'
import type { StudentName } from '@/services/students'

import { AttendanceRow } from './AttendanceRow'

type AttendanceListProps = {
  academyId: string
  sessionId: string
  students: StudentName[]
  initial: Map<string, AttendanceStatus>
  // Tells the page how many students are unmarked and if a save is running.
  onProgress?: (unmarked: number, busy: boolean) => void
}

// Each tap is saved at once. The screen updates first and goes back to the
// previous mark if the save fails. A student's buttons are locked while
// their mark is saving, so saves never overlap.
export function AttendanceList({ academyId, sessionId, students, initial, onProgress }: AttendanceListProps) {
  const [marks, setMarks] = useState(() => new Map(initial))
  const [saving, setSaving] = useState<Set<string>>(() => new Set())
  const [error, setError] = useState<string | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  // Student whose quick-note form is open, and the last one whose note was saved.
  const [noteFor, setNoteFor] = useState<string | null>(null)
  const [noteSavedFor, setNoteSavedFor] = useState<string | null>(null)
  // While a note is saving, no note form can be opened or closed.
  const [noteSaving, setNoteSaving] = useState(false)
  // Synchronous guard (state updates are not immediate).
  const pending = useRef(new Set<string>())
  // After a failed save the server may hold either mark, so the next tap is
  // always sent, even if it matches what the screen shows.
  const uncertain = useRef(new Set<string>())

  function setBusy(studentId: string, busy: boolean) {
    if (busy) pending.current.add(studentId)
    else pending.current.delete(studentId)
    setSaving(new Set(pending.current))
  }

  async function mark(studentId: string, status: AttendanceStatus) {
    if (bulkBusy || pending.current.has(studentId)) return
    const previous = marks.get(studentId)
    if (previous === status && !uncertain.current.has(studentId)) return
    setError(null)
    setBusy(studentId, true)
    setMarks((prev) => new Map(prev).set(studentId, status))
    try {
      await setAttendance(sessionId, studentId, status)
      uncertain.current.delete(studentId)
    } catch (err) {
      uncertain.current.add(studentId)
      setMarks((prev) => {
        const next = new Map(prev)
        if (previous) next.set(studentId, previous)
        else next.delete(studentId)
        return next
      })
      setError(toSpanishError(err))
    } finally {
      setBusy(studentId, false)
    }
  }

  // Marks only students that nobody has marked yet (checked by the
  // database), then reloads every mark from the server. All rows are
  // locked meanwhile, so the reload can't overwrite a newer tap.
  async function markRestPresent(ids: string[]) {
    setError(null)
    setBulkBusy(true)
    ids.forEach((id) => pending.current.add(id))
    setSaving(new Set(pending.current))
    const results = await Promise.allSettled(ids.map((id) => setAttendance(sessionId, id, 'present', true)))
    const failed = results.find((r) => r.status === 'rejected')
    if (failed) setError(toSpanishError(failed.reason))
    try {
      const fresh = await listAttendance(sessionId)
      setMarks(fresh)
      ids.forEach((id) => uncertain.current.delete(id))
    } catch {
      // Some marks may be saved but not shown: the next tap is always sent.
      ids.forEach((id) => uncertain.current.add(id))
      setError('No se pudo actualizar la lista. Recarga la página para ver las marcas guardadas.')
    }
    ids.forEach((id) => pending.current.delete(id))
    setSaving(new Set(pending.current))
    setBulkBusy(false)
  }

  const unmarked = students.filter((s) => !marks.has(s.id))
  const busy = bulkBusy || saving.size > 0
  useEffect(() => {
    onProgress?.(unmarked.length, busy)
  }, [onProgress, unmarked.length, busy])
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
        <Button variant="outline" disabled={bulkBusy || saving.size > 0} onClick={() => void markRestPresent(unmarked.map((s) => s.id))}>
          {bulkBusy ? 'Guardando…' : `Marcar los ${unmarked.length} sin marcar como presentes`}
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
            saving={bulkBusy || saving.has(student.id)}
            onChange={(status) => void mark(student.id, status)}
            noteOpen={noteFor === student.id}
            noteLocked={noteSaving}
            onToggleNote={() => {
              if (noteSaving) return
              setNoteSavedFor(null)
              setNoteFor(noteFor === student.id ? null : student.id)
            }}
            note={
              <NoteForm
                academyId={academyId}
                studentId={student.id}
                sessionId={sessionId}
                label={`Nota sobre ${student.firstName}`}
                onSaved={() => {
                  // Close only this student's form, never another one opened meanwhile.
                  setNoteFor((current) => (current === student.id ? null : current))
                  setNoteSavedFor(student.id)
                }}
                onCancel={() => setNoteFor(null)}
                onSavingChange={setNoteSaving}
              />
            }
            noteSaved={noteSavedFor === student.id}
          />
        ))}
      </ul>
    </div>
  )
}
