import { useSearchParams } from 'react-router'

import type { SessionOptions } from '@/components/sessions/useSessionOptions'

import { UNASSIGNED, type CalendarFilterValues } from './calendarClasses'
import { isIsoDate } from './calendarDates'

export type CalendarView = 'week' | 'month'

const ALL = 'todos'

const PARAM_NAMES = { coachId: 'entrenador', courtId: 'cancha', groupId: 'grupo' } as const

// View, date and filters live in the URL, so going back from a class returns
// to the same place. Coaches start with their own classes.
export function useCalendarParams(today: string, ownCoachId: string | null) {
  const [params, setParams] = useSearchParams()
  const view: CalendarView = params.get('vista') === 'mes' ? 'month' : 'week'
  const dateParam = params.get('fecha')
  const date = isIsoDate(dateParam) ? dateParam : today

  function update(changes: Record<string, string | null>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [name, value] of Object.entries(changes)) {
          if (value === null) next.delete(name)
          else next.set(name, value)
        }
        return next
      },
      { replace: true },
    )
  }

  // A filter for something that no longer exists would hide every class.
  function readFilters(options: SessionOptions): CalendarFilterValues {
    const known = (value: string | null, ids: string[]) =>
      value !== null && (value === UNASSIGNED || ids.includes(value)) ? value : ''
    const coachIds = options.coaches.map((c) => c.membershipId)
    const groupIds = options.groups.map((g) => g.id)
    const groupParam = params.get(PARAM_NAMES.groupId)
    return {
      coachId: known(params.get(PARAM_NAMES.coachId) ?? ownCoachId, coachIds),
      courtId: known(params.get(PARAM_NAMES.courtId), options.courts.map((c) => c.id)),
      groupId: groupParam !== null && groupIds.includes(groupParam) ? groupParam : '',
    }
  }

  return {
    view,
    date,
    readFilters,
    setView: (next: CalendarView) => update({ vista: next === 'month' ? 'mes' : null }),
    setDate: (next: string) => update({ fecha: next === today ? null : next }),
    // "All" is written out, because no value means "mine" for a coach.
    setFilter: (name: keyof CalendarFilterValues, value: string) => update({ [PARAM_NAMES[name]]: value || ALL }),
  }
}
