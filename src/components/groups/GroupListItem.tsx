import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import type { Group } from '@/services/groups'

import { findCoachName, findCourtName, scheduleLabel } from './groupFormat'
import type { GroupOptions } from './useGroupOptions'

export function GroupListItem({ group, options }: { group: Group; options: GroupOptions | null }) {
  const count = group.studentIds.length
  const details = [
    `${count} ${count === 1 ? 'alumno' : 'alumnos'}`,
    options ? findCoachName(options.coaches, group.coachMembershipId) : null,
    options ? findCourtName(options.courts, group.courtId) : null,
    group.isActive ? null : 'Archivado',
  ].filter(Boolean)
  const schedule = group.schedules.map((slot) => scheduleLabel(slot, true)).join(', ')

  return (
    <li>
      <Link
        to={`/alumnos/grupos/${group.id}`}
        className={`flex min-h-16 items-center gap-3 rounded-lg border-2 p-4 hover:bg-accent ${group.isActive ? '' : 'opacity-60'}`}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{group.name}</p>
          <p className="truncate text-muted-foreground">{schedule || 'Sin horario'}</p>
          <p className="truncate text-muted-foreground">{details.join(' · ')}</p>
        </div>
        <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
