import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { CalendarView } from './useCalendarParams'

type CalendarToolbarProps = {
  view: CalendarView
  title: string
  isCurrent: boolean
  onView: (view: CalendarView) => void
  onStep: (direction: -1 | 1) => void
  onToday: () => void
}

// Week/month switch, and arrows to move through time.
export function CalendarToolbar({ view, title, isCurrent, onView, onStep, onToday }: CalendarToolbarProps) {
  const unit = view === 'week' ? 'Semana' : 'Mes'
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Vista del calendario" className="grid grid-cols-2 gap-2">
        <Button variant={view === 'week' ? 'default' : 'outline'} aria-pressed={view === 'week'} onClick={() => onView('week')}>
          Semana
        </Button>
        <Button variant={view === 'month' ? 'default' : 'outline'} aria-pressed={view === 'month'} onClick={() => onView('month')}>
          Mes
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label={`${unit} anterior`} onClick={() => onStep(-1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <h2 aria-live="polite" className="min-w-0 flex-1 text-center text-lg font-bold">
          {title}
        </h2>
        <Button variant="outline" size="icon" aria-label={`${unit} siguiente`} onClick={() => onStep(1)}>
          <ChevronRight aria-hidden />
        </Button>
        <Button variant="outline" onClick={onToday} disabled={isCurrent}>
          Hoy
        </Button>
      </div>
    </div>
  )
}
