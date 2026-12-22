import type { NewSessionInput } from '@/services/sessions'

import { weekdayOf } from './sessionFormat'
import type { SessionOptions } from './useSessionOptions'

// Values for a new session opened from a class in the calendar
// (?grupo=…&fecha=…&inicio=…). Undefined when they do not match a weekly
// slot of an active group, so an old or mistyped link gives an empty form.
export function defaultsFromParams(params: URLSearchParams, options: SessionOptions): NewSessionInput | undefined {
  const date = params.get('fecha') ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined
  const group = options.groups.find((g) => g.isActive && g.id === params.get('grupo'))
  const slot = group?.schedules.find((s) => s.weekday === weekdayOf(date) && s.startTime === params.get('inicio'))
  if (!group || !slot) return undefined
  const court = options.courts.find((c) => c.id === group.courtId)
  return {
    groupId: group.id,
    date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    courtId: court?.isActive ? court.id : null,
    coachMembershipId: group.coachMembershipId,
  }
}
