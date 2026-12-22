import { useState, type FormEvent } from 'react'

import { coachLabel, scheduleLabel } from '@/components/groups/groupFormat'
import { todayIsoDate } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { toSpanishError } from '@/lib/errorMessage'
import type { Group } from '@/services/groups'
import type { NewSessionInput } from '@/services/sessions'

import { weekdayOf } from './sessionFormat'
import type { SessionOptions } from './useSessionOptions'

type SessionFormProps = {
  options: SessionOptions
  // Editing keeps the group fixed; creating lets the user pick it.
  initial?: NewSessionInput
  // Starting values of a new session, all of them still editable.
  defaults?: NewSessionInput
  submitLabel: string
  onSubmit: (values: NewSessionInput) => Promise<void>
  onCancel?: () => void
}

export function SessionForm({ options, initial, defaults, submitLabel, onSubmit, onCancel }: SessionFormProps) {
  const editing = initial !== undefined
  const start = initial ?? defaults
  const [groupId, setGroupId] = useState(start?.groupId ?? '')
  const [date, setDate] = useState(start?.date ?? todayIsoDate())
  const [startTime, setStartTime] = useState(start?.startTime ?? '')
  const [endTime, setEndTime] = useState(start?.endTime ?? '')
  const [courtId, setCourtId] = useState(start?.courtId ?? '')
  const [coachId, setCoachId] = useState(start?.coachMembershipId ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const group = options.groups.find((g) => g.id === groupId)
  const activeGroups = options.groups.filter((g) => g.isActive)
  const slots = group && date ? group.schedules.filter((s) => s.weekday === weekdayOf(date)) : []
  // Inactive courts are offered only if the session already uses one.
  const courts = options.courts.filter((c) => c.isActive || c.id === initial?.courtId)
  const unknownCoach = coachId !== '' && !options.coaches.some((c) => c.membershipId === coachId)

  // Picking a group fills in its court, coach and (if any) its slot that day.
  function chooseGroup(id: string) {
    setGroupId(id)
    const next: Group | undefined = options.groups.find((g) => g.id === id)
    if (!next) return
    // A court deactivated after it was given to the group is not offered.
    const court = options.courts.find((c) => c.id === next.courtId)
    setCourtId(court?.isActive ? court.id : '')
    setCoachId(next.coachMembershipId ?? '')
    const slot = date ? next.schedules.find((s) => s.weekday === weekdayOf(date)) : undefined
    if (slot) {
      setStartTime(slot.startTime)
      setEndTime(slot.endTime)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!groupId) return setError('Elige el grupo.')
    if (!date) return setError('Elige la fecha.')
    if (!startTime || !endTime) return setError('Escribe la hora de inicio y de fin.')
    if (endTime <= startTime) return setError('La hora de fin debe ser posterior a la de inicio.')
    setSubmitting(true)
    try {
      await onSubmit({ groupId, date, startTime, endTime, courtId: courtId || null, coachMembershipId: coachId || null })
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-5">
        {!editing && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="session-group">Grupo</Label>
            <NativeSelect id="session-group" value={groupId} onChange={(e) => chooseGroup(e.target.value)}>
              <option value="">Elige un grupo</option>
              {activeGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </NativeSelect>
            {activeGroups.length === 0 && (
              <p className="text-muted-foreground">Primero crea un grupo en Alumnos &gt; Grupos.</p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="session-date">Fecha</Label>
          <Input id="session-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        {slots.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold">Horario del grupo ese día</span>
            <div className="grid grid-cols-2 gap-2">
              {slots.map((slot) => {
                const selected = slot.startTime === startTime && slot.endTime === endTime
                return (
                  <Button
                    key={slot.id}
                    type="button"
                    variant={selected ? 'default' : 'outline'}
                    aria-pressed={selected}
                    onClick={() => {
                      setStartTime(slot.startTime)
                      setEndTime(slot.endTime)
                    }}
                  >
                    {scheduleLabel(slot, true)}
                  </Button>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="session-start">Inicio</Label>
            <Input id="session-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="session-end">Fin</Label>
            <Input id="session-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="session-court">Cancha (opcional)</Label>
          <NativeSelect id="session-court" value={courtId} onChange={(e) => setCourtId(e.target.value)}>
            <option value="">Sin asignar</option>
            {courts.map((court) => (
              <option key={court.id} value={court.id}>
                {court.name}
                {court.isActive ? '' : ' (inactiva)'}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="session-coach">Entrenador (opcional)</Label>
          <NativeSelect id="session-coach" value={coachId} onChange={(e) => setCoachId(e.target.value)}>
            <option value="">Sin asignar</option>
            {unknownCoach && <option value={coachId}>Entrenador actual</option>}
            {options.coaches.map((coach) => (
              <option key={coach.membershipId} value={coach.membershipId}>
                {coachLabel(coach)}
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
