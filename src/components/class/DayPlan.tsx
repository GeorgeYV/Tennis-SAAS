import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router'

import { FOCUS_LABELS } from '@/components/drills/drillFormat'
import { minutesBetween, totalMinutes } from '@/components/sessions/sessionFormat'
import type { Drill } from '@/services/drills'
import type { TrainingSession } from '@/services/sessions'

// Time blocks of the class. Tapping a block shows its objective and the
// drill's explanation.
export function DayPlan({ session, drills }: { session: TrainingSession; drills: Drill[] }) {
  const drillById = new Map(drills.map((d) => [d.id, d]))
  if (session.blocks.length === 0) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border-2 p-4">
        <p className="text-muted-foreground">Esta clase no tiene plan.</p>
        <Link to={`/entrenamientos/sesiones/${session.id}`} className="font-semibold underline">
          Armar el plan
        </Link>
      </div>
    )
  }

  // Minute at which each block starts.
  const starts = session.blocks.reduce<number[]>(
    (acc, _block, i) => [...acc, i === 0 ? 0 : acc[i - 1] + session.blocks[i - 1].durationMinutes],
    [],
  )
  return (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-semibold">
        {totalMinutes(session.blocks)} / {minutesBetween(session.startTime, session.endTime)} min
      </p>
      <ol className="flex flex-col gap-3">
        {session.blocks.map((block, index) => {
          const drill = block.drillId ? drillById.get(block.drillId) : undefined
          const from = starts[index]
          const to = from + block.durationMinutes
          return (
            <li key={index}>
              <details className="group rounded-lg border-2">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{block.title}</p>
                    <p className="text-muted-foreground">
                      Min {from}–{to} · {block.durationMinutes} min
                      {drill ? ` · ${FOCUS_LABELS[drill.focus]}` : ''}
                    </p>
                  </div>
                  <ChevronDown aria-hidden className="size-6 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="flex flex-col gap-2 border-t-2 p-3 text-lg">
                  <p>
                    <span className="font-semibold">Objetivo: </span>
                    {block.objective || '—'}
                  </p>
                  {drill?.description && <p className="whitespace-pre-line">{drill.description}</p>}
                </div>
              </details>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
