import { useState, type ComponentProps, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSpanishError } from '@/lib/errorMessage'
import type { DominantHand, StudentInput } from '@/services/students'

import { HAND_LABELS, todayIsoDate } from './studentFormat'

type StudentFormProps = {
  initial?: StudentInput
  submitLabel: string
  onSubmit: (values: StudentInput) => Promise<void>
  onCancel?: () => void
}

type Fields = Record<
  'firstName' | 'lastName' | 'birthDate' | 'level' | 'guardianName' | 'guardianPhone' | 'guardianEmail' | 'notes',
  string
>

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function toFields(initial?: StudentInput): Fields {
  return {
    firstName: initial?.firstName ?? '',
    lastName: initial?.lastName ?? '',
    birthDate: initial?.birthDate ?? '',
    level: initial?.level ?? '',
    guardianName: initial?.guardianName ?? '',
    guardianPhone: initial?.guardianPhone ?? '',
    guardianEmail: initial?.guardianEmail ?? '',
    notes: initial?.notes ?? '',
  }
}

// Empty text becomes null so optional columns stay empty in the database.
function optional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function StudentForm({ initial, submitLabel, onSubmit, onCancel }: StudentFormProps) {
  const [fields, setFields] = useState<Fields>(() => toFields(initial))
  const [hand, setHand] = useState<DominantHand | null>(initial?.dominantHand ?? null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function set(name: keyof Fields) {
    return (event: { target: { value: string } }) => setFields((prev) => ({ ...prev, [name]: event.target.value }))
  }

  function validate(): string | null {
    if (fields.firstName.trim() === '' || fields.lastName.trim() === '') return 'Escribe el nombre y el apellido.'
    // ISO dates compare correctly as strings; "today" uses the local date.
    if (fields.birthDate && (fields.birthDate <= '1900-01-01' || fields.birthDate > todayIsoDate())) {
      return 'Revisa la fecha de nacimiento.'
    }
    const email = fields.guardianEmail.trim()
    if (email && !EMAIL_PATTERN.test(email)) return 'Revisa el correo del padre o tutor.'
    const phone = fields.guardianPhone.trim()
    if (phone && phone.length < 3) return 'Revisa el teléfono del padre o tutor.'
    return null
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        firstName: fields.firstName.trim(),
        lastName: fields.lastName.trim(),
        birthDate: fields.birthDate || null,
        dominantHand: hand,
        level: optional(fields.level),
        guardianName: optional(fields.guardianName),
        guardianPhone: optional(fields.guardianPhone),
        guardianEmail: optional(fields.guardianEmail),
        notes: optional(fields.notes),
      })
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-5">
        <TextField id="student-first-name" label="Nombre" value={fields.firstName} onChange={set('firstName')} maxLength={60} autoComplete="off" />
        <TextField id="student-last-name" label="Apellidos" value={fields.lastName} onChange={set('lastName')} maxLength={60} autoComplete="off" />
        <TextField id="student-birth-date" label="Fecha de nacimiento (opcional)" type="date" value={fields.birthDate} onChange={set('birthDate')} min="1900-01-02" max={todayIsoDate()} />

        <div className="flex flex-col gap-2">
          <span className="text-base font-semibold">Mano hábil</span>
          <div className="grid grid-cols-3 gap-2">
            {(['right', 'left'] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant={hand === value ? 'default' : 'outline'}
                aria-pressed={hand === value}
                onClick={() => setHand(value)}
              >
                {HAND_LABELS[value]}
              </Button>
            ))}
            <Button type="button" variant={hand === null ? 'default' : 'outline'} aria-pressed={hand === null} onClick={() => setHand(null)}>
              Sin indicar
            </Button>
          </div>
        </div>

        <TextField id="student-level" label="Categoría o nivel (opcional)" value={fields.level} onChange={set('level')} maxLength={40} placeholder="Ej. Sub 12, Intermedio" />

        <div className="flex flex-col gap-5 border-t-2 pt-5">
          <h3 className="text-lg font-bold">Padre, madre o tutor</h3>
          <TextField id="guardian-name" label="Nombre (opcional)" value={fields.guardianName} onChange={set('guardianName')} maxLength={120} autoComplete="off" />
          <TextField id="guardian-phone" label="Teléfono (opcional)" type="tel" value={fields.guardianPhone} onChange={set('guardianPhone')} maxLength={30} autoComplete="off" />
          <TextField id="guardian-email" label="Correo (opcional)" type="email" value={fields.guardianEmail} onChange={set('guardianEmail')} maxLength={254} autoComplete="off" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="student-notes">Notas (opcional)</Label>
          <Textarea id="student-notes" value={fields.notes} onChange={set('notes')} maxLength={1000} placeholder="Alergias, lesiones, observaciones…" />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" size="lg" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}

type TextFieldProps = ComponentProps<typeof Input> & { id: string; label: string }

function TextField({ id, label, ...inputProps }: TextFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...inputProps} />
    </div>
  )
}
