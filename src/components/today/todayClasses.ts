import type { Group } from '@/services/groups'
import type { TrainingSession } from '@/services/sessions'

import { weekdayOf } from '@/components/sessions/sessionFormat'

// One class of today: a planned session, or a weekly slot of a group that
// has no session yet (it is created when the coach starts the class).
export type TodayClass = {
  key: string
  groupId: string
  groupName: string
  startTime: string
  endTime: string
  courtId: string | null
  coachMembershipId: string | null
  session: TrainingSession | null
}

export function buildTodayClasses(groups: Group[], sessions: TrainingSession[], date: string): TodayClass[] {
  const groupById = new Map(groups.map((g) => [g.id, g]))
  const classes: TodayClass[] = sessions.map((session) => ({
    key: session.id,
    groupId: session.groupId,
    groupName: groupById.get(session.groupId)?.name ?? 'Grupo',
    startTime: session.startTime,
    endTime: session.endTime,
    courtId: session.courtId,
    coachMembershipId: session.coachMembershipId,
    session,
  }))

  const weekday = weekdayOf(date)
  const taken = new Set(sessions.map((s) => `${s.groupId}|${s.startTime}`))
  for (const group of groups) {
    if (!group.isActive) continue
    for (const slot of group.schedules) {
      if (slot.weekday !== weekday || taken.has(`${group.id}|${slot.startTime}`)) continue
      classes.push({
        key: `${group.id}|${slot.startTime}`,
        groupId: group.id,
        groupName: group.name,
        startTime: slot.startTime,
        endTime: slot.endTime,
        courtId: group.courtId,
        coachMembershipId: group.coachMembershipId,
        session: null,
      })
    }
  }
  return classes.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.groupName.localeCompare(b.groupName))
}
