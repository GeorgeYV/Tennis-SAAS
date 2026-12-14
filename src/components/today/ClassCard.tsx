import { Play } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { TodayClass } from './buildTodayClasses'

type ClassCardProps = {
  item: TodayClass
  courtName: string | null
  busy: boolean
  onStart: () => void
}

// Large card: time, court and group, with a direct "Iniciar clase" button.
export function ClassCard({ item, courtName, busy, onStart }: ClassCardProps) {
  const planned = item.session ? item.session.blocks.length > 0 : false
  return (
    <li className="flex flex-col gap-3 rounded-lg border-2 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-2xl font-bold tabular-nums">
          {item.startTime}–{item.endTime}
        </p>
        <p className="truncate text-lg font-semibold">{courtName ?? 'Sin cancha'}</p>
      </div>
      <p className="truncate text-xl font-bold">{item.groupName}</p>
      <p className="text-muted-foreground">{planned ? 'Con plan del día' : 'Sin plan del día'}</p>
      <Button size="lg" onClick={onStart} disabled={busy}>
        <Play aria-hidden /> {busy ? 'Abriendo…' : 'Iniciar clase'}
      </Button>
    </li>
  )
}
