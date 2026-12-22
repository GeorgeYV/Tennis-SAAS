import { useMemo } from 'react'

import { useSession } from '@/app/useSession'
import { LoadError } from '@/components/sessions/LoadError'
import { useSessionOptions } from '@/components/sessions/useSessionOptions'
import { todayIsoDate } from '@/components/students/studentFormat'

import { CalendarFilters } from './CalendarFilters'
import { CalendarToolbar } from './CalendarToolbar'
import { MonthView } from './MonthView'
import { WeekView } from './WeekView'
import { buildCalendar, filterClasses } from './calendarClasses'
import { addDays, datesInRange, formatMonth, formatWeek, monthRange, weekRange } from './calendarDates'
import { useCalendarParams } from './useCalendarParams'
import { useCalendarSessions } from './useCalendarSessions'

// Weekly schedules and planned sessions together, by week or month.
export function ClassCalendar() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const today = todayIsoDate()
  const { view, date, readFilters, setView, setDate, setFilter } = useCalendarParams(
    today,
    membership?.role === 'coach' ? membership.id : null,
  )
  const { from, to } = view === 'week' ? weekRange(date) : monthRange(date)
  const { options, error: optionsError, retry: retryOptions } = useSessionOptions(academyId)
  const { sessions, error, retry } = useCalendarSessions(academyId, from, to)

  const calendar = useMemo(
    () => (options && sessions ? buildCalendar(options.groups, sessions, datesInRange({ from, to }), today) : null),
    [options, sessions, from, to, today],
  )

  // Moving by month lands on today or on the 1st, never on a missing day 31.
  function step(direction: -1 | 1) {
    if (view === 'week') return setDate(addDays(date, direction * 7))
    const next = monthRange(direction === 1 ? addDays(to, 1) : addDays(from, -1))
    setDate(today >= next.from && today <= next.to ? today : next.from)
  }

  const filters = options && readFilters(options)
  const visible =
    calendar && filters && new Map([...calendar].map(([day, classes]) => [day, filterClasses(classes, filters)]))

  return (
    <div className="flex flex-col gap-4">
      <CalendarToolbar
        view={view}
        title={view === 'week' ? formatWeek({ from, to }) : formatMonth(date)}
        isCurrent={date === today}
        onView={setView}
        onStep={step}
        onToday={() => setDate(today)}
      />
      {optionsError && <LoadError message={optionsError} onRetry={retryOptions} />}
      {options && filters && <CalendarFilters options={options} values={filters} onChange={setFilter} />}
      {error && <LoadError message={error} onRetry={retry} />}
      {!visible && !error && !optionsError && <p className="text-muted-foreground">Cargando calendario…</p>}
      {options && visible && view === 'week' && <WeekView days={visible} today={today} options={options} />}
      {options && visible && view === 'month' && (
        <MonthView days={visible} selected={date} today={today} options={options} onSelect={setDate} />
      )}
    </div>
  )
}
