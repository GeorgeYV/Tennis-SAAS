import { coachLabel } from '@/components/groups/groupFormat'
import type { SessionOptions } from '@/components/sessions/useSessionOptions'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'

import { UNASSIGNED, type CalendarFilterValues } from './calendarClasses'

type CalendarFiltersProps = {
  options: SessionOptions
  values: CalendarFilterValues
  onChange: (name: keyof CalendarFilterValues, value: string) => void
}

// Coach, court and group pickers above the calendar.
export function CalendarFilters({ options, values, onChange }: CalendarFiltersProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-1">
        <Label htmlFor="calendar-coach">Entrenador</Label>
        <NativeSelect id="calendar-coach" value={values.coachId} onChange={(e) => onChange('coachId', e.target.value)}>
          <option value="">Todos</option>
          {options.coaches.map((coach) => (
            <option key={coach.membershipId} value={coach.membershipId}>
              {coachLabel(coach)}
            </option>
          ))}
          <option value={UNASSIGNED}>Sin entrenador</option>
        </NativeSelect>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor="calendar-court">Cancha</Label>
        <NativeSelect id="calendar-court" value={values.courtId} onChange={(e) => onChange('courtId', e.target.value)}>
          <option value="">Todas</option>
          {options.courts.map((court) => (
            <option key={court.id} value={court.id}>
              {court.name}
              {court.isActive ? '' : ' (inactiva)'}
            </option>
          ))}
          <option value={UNASSIGNED}>Sin cancha</option>
        </NativeSelect>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor="calendar-group">Grupo</Label>
        <NativeSelect id="calendar-group" value={values.groupId} onChange={(e) => onChange('groupId', e.target.value)}>
          <option value="">Todos</option>
          {options.groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
              {group.isActive ? '' : ' (archivado)'}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}
