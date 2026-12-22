import { buildTodayClasses, type TodayClass } from '@/components/today/buildTodayClasses'
import type { Group } from '@/services/groups'
import type { TrainingSession } from '@/services/sessions'

// A class on a date, with the clashes it has with other classes that day.
export type CalendarClass = TodayClass & {
  date: string
  // Groups that use the same court, or have the same coach, at the same time.
  sharesCourtWith: string[]
  sharesCoachWith: string[]
}

// Value of a filter for classes without a coach or court.
export const UNASSIGNED = 'sin'

export type CalendarFilterValues = {
  // '' means all.
  coachId: string
  courtId: string
  groupId: string
}

function overlaps(a: TodayClass, b: TodayClass): boolean {
  return a.startTime < b.endTime && b.startTime < a.endTime
}

// Classes of each date. From today on: planned sessions plus the groups'
// weekly slots. Before today only the sessions: weekly schedules do not say
// since when they apply, so projecting them back would invent classes.
export function buildCalendar(
  groups: Group[],
  sessions: TrainingSession[],
  dates: string[],
  today: string,
): Map<string, CalendarClass[]> {
  const sessionsByDate = new Map<string, TrainingSession[]>()
  for (const session of sessions) {
    const sameDay = sessionsByDate.get(session.date)
    if (sameDay) sameDay.push(session)
    else sessionsByDate.set(session.date, [session])
  }

  return new Map(
    dates.map((date) => {
      const upcoming = date >= today
      const classes = buildTodayClasses(groups, sessionsByDate.get(date) ?? [], date).filter((c) => upcoming || c.session)
      // Clashes only matter while they can still be fixed.
      const others = (item: TodayClass) => (upcoming ? classes.filter((c) => c !== item && overlaps(c, item)) : [])
      return [
        date,
        classes.map((item) => ({
          ...item,
          date,
          sharesCourtWith: others(item)
            .filter((c) => c.courtId !== null && c.courtId === item.courtId)
            .map((c) => c.groupName),
          sharesCoachWith: others(item)
            .filter((c) => c.coachMembershipId !== null && c.coachMembershipId === item.coachMembershipId)
            .map((c) => c.groupName),
        })),
      ]
    }),
  )
}

export function hasClash(item: CalendarClass): boolean {
  return item.sharesCourtWith.length > 0 || item.sharesCoachWith.length > 0
}

function matches(filter: string, id: string | null): boolean {
  return filter === '' || (filter === UNASSIGNED ? id === null : filter === id)
}

export function filterClasses(classes: CalendarClass[], filters: CalendarFilterValues): CalendarClass[] {
  return classes.filter(
    (c) =>
      matches(filters.coachId, c.coachMembershipId) &&
      matches(filters.courtId, c.courtId) &&
      (filters.groupId === '' || filters.groupId === c.groupId),
  )
}
