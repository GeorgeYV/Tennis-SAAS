import type { ReactNode } from 'react'

import type { Student } from '@/services/students'

import { ageFromBirthDate, HAND_LABELS } from './studentFormat'

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function StudentDetails({ student }: { student: Student }) {
  const age = ageFromBirthDate(student.birthDate)
  const birth = student.birthDate
    ? `${dateFormat.format(new Date(student.birthDate))}${age !== null ? ` (${age} años)` : ''}`
    : null

  return (
    <dl className="flex flex-col gap-4">
      <Row label="Fecha de nacimiento" value={birth} />
      <Row label="Mano hábil" value={student.dominantHand ? HAND_LABELS[student.dominantHand] : null} />
      <Row label="Categoría o nivel" value={student.level} />
      <Row label="Padre, madre o tutor" value={student.guardianName} />
      <Row
        label="Teléfono"
        value={student.guardianPhone && <a className="underline" href={`tel:${student.guardianPhone}`}>{student.guardianPhone}</a>}
      />
      <Row
        label="Correo"
        value={student.guardianEmail && <a className="underline break-all" href={`mailto:${student.guardianEmail}`}>{student.guardianEmail}</a>}
      />
      <Row label="Notas" value={student.notes && <span className="whitespace-pre-line">{student.notes}</span>} />
    </dl>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
      <dd className="text-lg">{value || '—'}</dd>
    </div>
  )
}
