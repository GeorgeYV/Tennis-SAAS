import { TriangleAlert } from 'lucide-react'

import { formatSessionDate, weekdayOf } from '@/components/sessions/sessionFormat'
import type { SessionOptions } from '@/components/sessions/useSessionOptions'
import { cn } from '@/lib/utils'

import { CalendarClassItem } from './CalendarClassItem'
import { hasClash, type CalendarClass } from './calendarClasses'
import { dayOfMonth } from './calendarDates'

type MonthViewProps = {
  days: Map<string, CalendarClass[]>
  selected: string
  today: string
  options: SessionOptions
  onSelect: (date: string) => void
}

const WEEKDAY_INITIALS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function dayLabel(date: string, count: number, clash: boolean): string {
  const classes = count === 0 ? 'sin clases' : count === 1 ? '1 clase' : `${count} clases`
  return `${formatSessionDate(date)}, ${classes}${clash ? ', con choque de horario' : ''}`
}

// Number of classes per day; the chosen day's classes are listed below.
export function MonthView({ days, selected, today, options, onSelect }: MonthViewProps) {
  const dates = [...days.keys()]
  // Empty cells before the 1st, so every date falls under its weekday.
  const offset = weekdayOf(dates[0]) - 1
  const selectedClasses = days.get(selected) ?? []
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div aria-hidden className="grid grid-cols-7 gap-1 pb-1 text-center text-sm font-bold text-muted-foreground">
          {WEEKDAY_INITIALS.map((initial) => (
            <span key={initial}>{initial}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {dates.map((date, index) => {
            const classes = days.get(date) ?? []
            const clash = classes.some(hasClash)
            return (
              <button
                key={date}
                type="button"
                aria-label={dayLabel(date, classes.length, clash)}
                aria-pressed={date === selected}
                aria-current={date === today ? 'date' : undefined}
                onClick={() => onSelect(date)}
                style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center rounded-md border-2 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:min-h-18',
                  date === today && 'border-primary',
                  date === selected && 'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
                )}
              >
                <span className={cn('text-sm', date === today && 'font-bold underline')}>{dayOfMonth(date)}</span>
                <span className="flex min-h-6 items-center gap-0.5 text-lg leading-6 font-bold tabular-nums">
                  {classes.length || ''}
                  {clash && (
                    <TriangleAlert
                      aria-hidden
                      className={cn('size-4', date === selected ? 'text-primary-foreground' : 'text-destructive')}
                    />
                  )}
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">El número grande es la cantidad de clases del día. El triángulo avisa que dos clases coinciden en cancha o entrenador.</p>
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-lg font-bold">{formatSessionDate(selected)}</h3>
        {selectedClasses.length === 0 ? (
          <p className="rounded-lg border-2 p-4 text-muted-foreground">
            {selected < today ? 'No hay clases registradas ese día.' : 'No hay clases ese día.'}
          </p>
        ) : (
          <ul className="grid gap-2 lg:grid-cols-2">
            {selectedClasses.map((item) => (
              <CalendarClassItem key={item.key} item={item} options={options} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
