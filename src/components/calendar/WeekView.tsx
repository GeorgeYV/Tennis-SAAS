import { WEEKDAY_LABELS } from '@/components/groups/groupFormat'
import { weekdayOf } from '@/components/sessions/sessionFormat'
import type { SessionOptions } from '@/components/sessions/useSessionOptions'
import { cn } from '@/lib/utils'

import { CalendarClassItem } from './CalendarClassItem'
import type { CalendarClass } from './calendarClasses'
import { dayOfMonth } from './calendarDates'

type WeekViewProps = {
  days: Map<string, CalendarClass[]>
  today: string
  options: SessionOptions
}

// A list by day on phones; seven columns on wide screens.
export function WeekView({ days, today, options }: WeekViewProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-7 xl:gap-2">
      {[...days].map(([date, classes]) => (
        <section key={date} aria-current={date === today ? 'date' : undefined} className="flex min-w-0 flex-col gap-2">
          <h3
            className={cn(
              'rounded-md px-3 py-2 font-bold xl:px-2',
              date === today ? 'bg-primary text-primary-foreground' : 'bg-muted',
            )}
          >
            {WEEKDAY_LABELS[weekdayOf(date)]} {dayOfMonth(date)}
          </h3>
          {classes.length === 0 ? (
            <p className="px-3 text-muted-foreground xl:px-2">{date < today ? 'Sin registro' : 'Sin clases'}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {classes.map((item) => (
                <CalendarClassItem key={item.key} item={item} options={options} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
