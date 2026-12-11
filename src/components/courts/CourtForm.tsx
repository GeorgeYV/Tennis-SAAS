import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import type { CourtInput, CourtSurface } from '@/services/courts'

import { SURFACE_LABELS, SURFACES } from './surfaceLabels'

type CourtFormProps = {
  idPrefix: string
  initial?: CourtInput
  submitLabel: string
  onSubmit: (values: CourtInput) => Promise<void>
  onCancel?: () => void
}

export function CourtForm({ idPrefix, initial, submitLabel, onSubmit, onCancel }: CourtFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [surface, setSurface] = useState<CourtSurface>(initial?.surface ?? 'clay')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const trimmed = name.trim()
    if (trimmed.length === 0) {
      setError('Escribe el nombre o número de la cancha.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ name: trimmed, surface })
      if (!initial) {
        setName('')
        setSurface('clay')
      }
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-name`}>Nombre o número</Label>
        <Input
          id={`${idPrefix}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Ej. Cancha 1"
          disabled={submitting}
          required
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-semibold">Superficie</legend>
        <div className="grid grid-cols-3 gap-2">
          {SURFACES.map((value) => (
            <Button
              key={value}
              type="button"
              variant={surface === value ? 'default' : 'outline'}
              aria-pressed={surface === value}
              disabled={submitting}
              onClick={() => setSurface(value)}
            >
              {SURFACE_LABELS[value]}
            </Button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}
