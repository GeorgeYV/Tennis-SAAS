import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSpanishError } from '@/lib/errorMessage'
import type { DrillFocus, DrillInput } from '@/services/drills'

import { FOCUS_LABELS, FOCUS_ORDER } from './drillFormat'

type DrillFormProps = {
  initial?: DrillInput
  submitLabel: string
  onSubmit: (values: DrillInput) => Promise<void>
  onCancel?: () => void
}

const QUICK_MINUTES = [5, 10, 15, 20, 30]

export function DrillForm({ initial, submitLabel, onSubmit, onCancel }: DrillFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [focus, setFocus] = useState<DrillFocus | null>(initial?.focus ?? null)
  const [minutes, setMinutes] = useState(initial ? String(initial.durationMinutes) : '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const duration = Number(minutes)
    if (name.trim() === '') return setError('Escribe el nombre del ejercicio.')
    if (!focus) return setError('Elige el enfoque del ejercicio.')
    if (!Number.isInteger(duration) || duration < 1 || duration > 180) {
      return setError('La duración debe ser de 1 a 180 minutos.')
    }
    setSubmitting(true)
    try {
      const trimmed = description.trim()
      await onSubmit({ name: name.trim(), focus, durationMinutes: duration, description: trimmed === '' ? null : trimmed })
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="drill-name">Nombre</Label>
          <Input id="drill-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" placeholder="Ej. Cruzados de derecha" />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-base font-semibold">Enfoque</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FOCUS_ORDER.map((value) => (
              <Button key={value} type="button" variant={focus === value ? 'default' : 'outline'} aria-pressed={focus === value} onClick={() => setFocus(value)}>
                {FOCUS_LABELS[value]}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="drill-minutes">Duración (minutos)</Label>
          <div className="grid grid-cols-5 gap-2">
            {QUICK_MINUTES.map((value) => (
              <Button
                key={value}
                type="button"
                variant={minutes === String(value) ? 'default' : 'outline'}
                aria-pressed={minutes === String(value)}
                onClick={() => setMinutes(String(value))}
              >
                {value}
              </Button>
            ))}
          </div>
          <Input id="drill-minutes" type="number" inputMode="numeric" min={1} max={180} step={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Otra duración" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="drill-description">Objetivo y explicación (opcional)</Label>
          <Textarea id="drill-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="Qué se trabaja y cómo se hace el ejercicio…" />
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
