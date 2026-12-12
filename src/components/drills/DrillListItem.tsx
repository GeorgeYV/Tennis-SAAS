import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import type { Drill } from '@/services/drills'

import { FOCUS_LABELS, minutesLabel } from './drillFormat'

export function DrillListItem({ drill }: { drill: Drill }) {
  const details = [FOCUS_LABELS[drill.focus], minutesLabel(drill.durationMinutes), drill.isActive ? null : 'Archivado']
    .filter(Boolean)
    .join(' · ')

  return (
    <li>
      <Link
        to={`/entrenamientos/ejercicios/${drill.id}`}
        className={`flex min-h-16 items-center gap-3 rounded-lg border-2 p-4 hover:bg-accent ${drill.isActive ? '' : 'opacity-60'}`}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{drill.name}</p>
          <p className="truncate text-muted-foreground">{details}</p>
        </div>
        <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
