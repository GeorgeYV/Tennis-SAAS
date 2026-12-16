import { WEEKDAY_LABELS } from '@/components/groups/groupFormat'
import type { MyScheduleSlot } from '@/services/familyPortal'

// Weekly classes of one student, as the family sees them.
export function MyStudentSchedule({ slots }: { slots: MyScheduleSlot[] }) {
  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">Horario</h2>
      {slots.length === 0 ? (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no tiene clases asignadas.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {slots.map((slot) => (
            <li
              key={`${slot.groupName}-${slot.weekday}-${slot.startTime}`}
              className="flex flex-col gap-1 rounded-lg border-2 p-4"
            >
              <p className="text-lg font-bold">
                {WEEKDAY_LABELS[slot.weekday]} {slot.startTime}–{slot.endTime}
              </p>
              <p>{slot.groupName}</p>
              {slot.courtName && <p className="text-muted-foreground">Cancha: {slot.courtName}</p>}
              {slot.coachName && <p className="text-muted-foreground">Entrenador: {slot.coachName}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
