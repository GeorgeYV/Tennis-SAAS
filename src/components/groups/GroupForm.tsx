import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { toSpanishError } from '@/lib/errorMessage'
import type { GroupInput } from '@/services/groups'

import { coachLabel } from './groupFormat'
import type { GroupOptions } from './useGroupOptions'

type GroupFormProps = {
  initial?: GroupInput
  options: GroupOptions
  locked?: boolean
  submitLabel: string
  onSubmit: (values: GroupInput) => Promise<void>
  onCancel?: () => void
}

export function GroupForm({ initial, options, locked = false, submitLabel, onSubmit, onCancel }: GroupFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [coachId, setCoachId] = useState(initial?.coachMembershipId ?? '')
  const [courtId, setCourtId] = useState(initial?.courtId ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Inactive courts are offered only if the group already uses one.
  const courts = options.courts.filter((c) => c.isActive || c.id === initial?.courtId)
  // A coach who joined after the options loaded still shows as selected.
  const unknownCoach = coachId !== '' && !options.coaches.some((c) => c.membershipId === coachId)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (name.trim() === '') {
      setError('Escribe el nombre del grupo.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ name: name.trim(), coachMembershipId: coachId || null, courtId: courtId || null })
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
          <Label htmlFor="group-name">Nombre del grupo</Label>
          <Input
            id="group-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Ej. Sub 12 tarde"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="group-coach">Entrenador (opcional)</Label>
          <NativeSelect id="group-coach" value={coachId} onChange={(e) => setCoachId(e.target.value)}>
            <option value="">Sin asignar</option>
            {unknownCoach && <option value={coachId}>Entrenador actual</option>}
            {options.coaches.map((coach) => (
              <option key={coach.membershipId} value={coach.membershipId}>
                {coachLabel(coach)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="group-court">Cancha (opcional)</Label>
          <NativeSelect id="group-court" value={courtId} onChange={(e) => setCourtId(e.target.value)}>
            <option value="">Sin asignar</option>
            {courts.map((court) => (
              <option key={court.id} value={court.id}>
                {court.name}
                {court.isActive ? '' : ' (inactiva)'}
              </option>
            ))}
          </NativeSelect>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="lg" className="flex-1" disabled={submitting || locked}>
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
