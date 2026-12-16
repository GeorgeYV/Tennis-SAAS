import { MessageCircle, Phone } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

import type { Student } from '@/services/students'

import { ageFromBirthDate, HAND_LABELS } from './studentFormat'
import { whatsAppLink } from './whatsapp'

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function StudentDetails({ student }: { student: Student }) {
  const age = ageFromBirthDate(student.birthDate)
  const birth = student.birthDate
    ? `${dateFormat.format(new Date(student.birthDate))}${age !== null ? ` (${age} años)` : ''}`
    : null

  const whatsApp = student.guardianPhone ? whatsAppLink(student.guardianPhone) : null

  return (
    <dl className="flex flex-col gap-4">
      <Row label="Fecha de nacimiento" value={birth} />
      <Row label="Mano hábil" value={student.dominantHand ? HAND_LABELS[student.dominantHand] : null} />
      <Row label="Categoría o nivel" value={student.level} />
      <Row label="Padre, madre o tutor" value={student.guardianName} />
      <Row
        label="Teléfono"
        value={
          student.guardianPhone && (
            <div className="flex flex-col gap-2">
              <span>{student.guardianPhone}</span>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="outline">
                  <a href={`tel:${student.guardianPhone}`}>
                    <Phone aria-hidden /> Llamar
                  </a>
                </Button>
                {whatsApp && (
                  <Button asChild variant="outline">
                    <a href={whatsApp} target="_blank" rel="noopener noreferrer">
                      <MessageCircle aria-hidden /> WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )
        }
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
