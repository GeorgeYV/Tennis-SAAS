import { NotebookPen } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import type { AttendanceStatus } from '@/services/attendance'
import type { StudentName } from '@/services/students'

const OPTIONS: { status: AttendanceStatus; label: string; active: string }[] = [
  { status: 'present', label: 'Presente', active: 'border-green-700 bg-green-700 text-white' },
  { status: 'absent', label: 'Ausente', active: 'border-red-700 bg-red-700 text-white' },
  { status: 'excused', label: 'Justificado', active: 'border-amber-600 bg-amber-600 text-white' },
]

type AttendanceRowProps = {
  student: StudentName
  status: AttendanceStatus | undefined
  saving: boolean
  onChange: (status: AttendanceStatus) => void
  noteOpen: boolean
  // True while a note is saving: the note button can't open or close forms.
  noteLocked: boolean
  onToggleNote: () => void
  // The note form, shown under the buttons while noteOpen.
  note: ReactNode
  // Shows a short confirmation after a note was saved.
  noteSaved: boolean
}

function initials(student: StudentName): string {
  return `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase()
}

// One student: initials, name, a quick-note button and three large
// attendance buttons (one tap each).
export function AttendanceRow({ student, status, saving, onChange, noteOpen, noteLocked, onToggleNote, note, noteSaved }: AttendanceRowProps) {
  const name = `${student.firstName} ${student.lastName}`
  return (
    <li className="flex flex-col gap-3 rounded-lg border-2 p-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-lg font-bold"
        >
          {initials(student)}
        </span>
        <p className="min-w-0 flex-1 truncate text-lg font-bold">{name}</p>
        {saving && <span className="text-sm text-muted-foreground">Guardando…</span>}
        <button
          type="button"
          aria-expanded={noteOpen}
          aria-label={`Nota rápida de ${name}`}
          onClick={onToggleNote}
          disabled={noteLocked}
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-md border-2 disabled:opacity-60',
            noteOpen ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent',
          )}
        >
          <NotebookPen aria-hidden />
        </button>
      </div>
      <div role="group" aria-label={`Asistencia de ${name}`} className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => {
          const selected = status === option.status
          return (
            <button
              key={option.status}
              type="button"
              aria-pressed={selected}
              disabled={saving}
              onClick={() => onChange(option.status)}
              className={cn(
                'min-h-14 rounded-md border-2 px-1 text-base font-bold transition-colors disabled:opacity-60',
                selected ? option.active : 'bg-background hover:bg-accent',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
      {noteOpen && note}
      {noteSaved && !noteOpen && (
        <p role="status" className="font-semibold text-green-800">
          Nota guardada. La verás en la ficha del alumno.
        </p>
      )}
    </li>
  )
}
