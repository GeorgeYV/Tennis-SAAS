import { ClipboardCheck, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { TodayClass } from './buildTodayClasses'
import { timeUntil, type ClassPhase } from './classPhase'

type ClassCardProps = {
  item: TodayClass
  courtName: string | null
  phase: ClassPhase
  // Current HH:MM, for the time left until the next class.
  now: string
  // Students with an attendance mark, and the group's size.
  marked: number
  total: number
  busy: boolean
  onStart: () => void
}

const BADGES: Partial<Record<ClassPhase, { label: string; className: string }>> = {
  now: { label: 'En curso', className: 'bg-primary text-primary-foreground' },
  next: { label: 'Próxima', className: 'border-2 border-primary text-primary' },
  done: { label: 'Terminada', className: 'bg-muted text-muted-foreground' },
}

function actionLabel(phase: ClassPhase, marked: number, count: string): string {
  if (marked === 0) return phase === 'done' ? 'Pasar asistencia' : 'Iniciar clase'
  return phase === 'done' ? `Ver asistencia (${count})` : `Continuar clase (${count})`
}

// Large card: time, court and group, with a direct button to open the class.
// The current class stands out; finished ones step back.
export function ClassCard({ item, courtName, phase, now, marked, total, busy, onStart }: ClassCardProps) {
  const planned = item.session ? item.session.blocks.length > 0 : false
  const badge = BADGES[phase]
  const count = `${marked}/${Math.max(total, marked)}`
  // A finished class with attendance taken only needs a quiet "view" button.
  const settled = phase === 'done' && marked > 0
  return (
    <li
      aria-current={phase === 'now' ? 'time' : undefined}
      className={cn(
        'flex flex-col gap-3 rounded-lg border-2 p-4',
        phase === 'now' && 'border-4 border-primary',
        phase === 'done' && 'bg-muted/60',
      )}
    >
      {badge && (
        <span className={cn('self-start rounded-full px-3 py-1 text-sm font-bold', badge.className)}>
          {phase === 'next' ? `${badge.label} · ${timeUntil(now, item.startTime)}` : badge.label}
        </span>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-2xl font-bold tabular-nums">
          {item.startTime}–{item.endTime}
        </p>
        <p className="truncate text-lg font-semibold">{courtName ?? 'Sin cancha'}</p>
      </div>
      <p className="truncate text-xl font-bold">{item.groupName}</p>
      <p className="text-muted-foreground">{planned ? 'Con plan del día' : 'Sin plan del día'}</p>
      <Button size="lg" variant={settled ? 'outline' : 'default'} onClick={onStart} disabled={busy}>
        {settled ? <ClipboardCheck aria-hidden /> : <Play aria-hidden />}
        {busy ? 'Abriendo…' : actionLabel(phase, marked, count)}
      </Button>
    </li>
  )
}
