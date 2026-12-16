import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import { findCourtName } from '@/components/groups/groupFormat'
import type { TrainingSession } from '@/services/sessions'

import { formatSessionDate, minutesBetween, totalMinutes } from './sessionFormat'
import type { SessionOptions } from './useSessionOptions'

export function SessionListItem({ session, options }: { session: TrainingSession; options: SessionOptions | null }) {
  const groupName = options?.groups.find((g) => g.id === session.groupId)?.name ?? 'Grupo'
  const court = options ? findCourtName(options.courts, session.courtId) : null
  const planned = totalMinutes(session.blocks)
  const length = minutesBetween(session.startTime, session.endTime)
  const plan = session.blocks.length === 0 ? 'Sin plan' : `Plan: ${planned} / ${length} min`

  return (
    <li>
      <Link
        to={`/entrenamientos/sesiones/${session.id}`}
        className="flex min-h-16 items-center gap-3 rounded-lg border-2 p-4 hover:bg-accent"
      >
        <div className="min-w-0 flex-1">
          {/* The time never gets cut off: a long group name gives way first. */}
          <div className="flex items-baseline gap-3">
            <p className="min-w-0 flex-1 truncate text-lg font-bold">{groupName}</p>
            <p className="shrink-0 text-lg font-bold tabular-nums">
              {session.startTime}–{session.endTime}
            </p>
          </div>
          <p className="text-muted-foreground">{formatSessionDate(session.date)}</p>
          <p className="truncate text-muted-foreground">{[court, plan].filter(Boolean).join(' · ')}</p>
        </div>
        <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
