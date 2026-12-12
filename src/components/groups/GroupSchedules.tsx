import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { GroupSchedule, Weekday } from '@/services/groups'

import { scheduleLabel, WEEKDAY_LABELS, WEEKDAYS } from './groupFormat'

type GroupSchedulesProps = {
  schedules: GroupSchedule[]
  locked: boolean
  onAdd: (slot: Omit<GroupSchedule, 'id'>) => Promise<string | null>
  onRemove: (scheduleId: string) => Promise<string | null>
}

// Weekly time slots of a group. A slot is removed and added again to change it.
export function GroupSchedules({ schedules, locked, onAdd, onRemove }: GroupSchedulesProps) {
  const [weekday, setWeekday] = useState<Weekday>(1)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!startTime || !endTime) {
      setError('Indica la hora de inicio y de fin.')
      return
    }
    // "HH:MM" strings compare correctly as text.
    if (endTime <= startTime) {
      setError('La hora de fin debe ser posterior a la de inicio.')
      return
    }
    if (schedules.some((s) => s.weekday === weekday && s.startTime < endTime && startTime < s.endTime)) {
      setError('Ese horario se cruza con otro del mismo día.')
      return
    }
    const problem = await onAdd({ weekday, startTime, endTime })
    if (problem) setError(problem)
    else {
      setStartTime('')
      setEndTime('')
    }
  }

  async function handleRemove(scheduleId: string) {
    setError(null)
    setError(await onRemove(scheduleId))
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Horario semanal</h2>
      {schedules.length === 0 ? (
        <p className="text-muted-foreground">Este grupo aún no tiene horario.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {schedules.map((slot) => (
            <li key={slot.id} className="flex min-h-14 items-center gap-3 rounded-lg border-2 px-4">
              <span className="flex-1 text-lg font-semibold">{scheduleLabel(slot)}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar ${scheduleLabel(slot)}`}
                disabled={locked}
                onClick={() => void handleRemove(slot.id)}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-3 rounded-lg border-2 border-dashed p-4" noValidate>
        <fieldset disabled={locked} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="slot-weekday">Día</Label>
            <NativeSelect id="slot-weekday" value={weekday} onChange={(e) => setWeekday(Number(e.target.value) as Weekday)}>
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {WEEKDAY_LABELS[day]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="slot-start">Desde</Label>
              <Input id="slot-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="slot-end">Hasta</Label>
              <Input id="slot-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <Button type="submit" variant="outline" size="lg">
            Añadir horario
          </Button>
        </fieldset>
        {error && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}
