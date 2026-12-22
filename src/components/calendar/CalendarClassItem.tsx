import { TriangleAlert } from 'lucide-react'
import { Link, useLocation } from 'react-router'

import { findCoachName, findCourtName } from '@/components/groups/groupFormat'
import type { SessionOptions } from '@/components/sessions/useSessionOptions'

import type { CalendarClass } from './calendarClasses'

// Opens the session, or the "new session" form filled in with this class.
function classLink(item: CalendarClass): string {
  if (item.session) return `/entrenamientos/sesiones/${item.session.id}`
  const params = new URLSearchParams({ grupo: item.groupId, fecha: item.date, inicio: item.startTime })
  return `/entrenamientos/sesiones/nueva?${params}`
}

// One class in the calendar: time, group, court, coach and any clash.
export function CalendarClassItem({ item, options }: { item: CalendarClass; options: SessionOptions }) {
  const location = useLocation()
  const coach = item.coachMembershipId ? (findCoachName(options.coaches, item.coachMembershipId) ?? 'Entrenador') : 'Sin entrenador'
  const planned = (item.session?.blocks.length ?? 0) > 0
  const clashes = [
    item.sharesCourtWith.length > 0 && `Misma cancha que ${item.sharesCourtWith.join(', ')}`,
    item.sharesCoachWith.length > 0 && `Mismo entrenador que ${item.sharesCoachWith.join(', ')}`,
  ].filter((text) => text !== false)

  return (
    <li>
      <Link
        to={classLink(item)}
        state={{ from: `${location.pathname}${location.search}` }}
        className="flex min-h-16 flex-col rounded-lg border-2 p-3 break-words hover:bg-accent xl:p-2"
      >
        <span className="font-bold tabular-nums">
          {item.startTime}–{item.endTime}
        </span>
        <span className="font-semibold">{item.groupName}</span>
        <span className="text-sm text-muted-foreground">
          {findCourtName(options.courts, item.courtId) ?? 'Sin cancha'} · {coach}
        </span>
        <span className="text-sm text-muted-foreground">{planned ? 'Con plan' : 'Sin plan'}</span>
        {clashes.map((text) => (
          <span key={text} className="mt-1 flex items-start gap-1 text-sm font-semibold text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0">{text}</span>
          </span>
        ))}
      </Link>
    </li>
  )
}
