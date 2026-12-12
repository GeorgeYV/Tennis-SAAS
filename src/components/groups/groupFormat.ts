import type { Court } from '@/services/courts'
import type { GroupCoach, GroupSchedule, Weekday } from '@/services/groups'

export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7]

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
}

const WEEKDAY_SHORT: Record<Weekday, string> = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb', 7: 'Dom' }

export function scheduleLabel(slot: GroupSchedule, short = false): string {
  const day = short ? WEEKDAY_SHORT[slot.weekday] : WEEKDAY_LABELS[slot.weekday]
  return `${day} ${slot.startTime}–${slot.endTime}`
}

export function coachLabel(coach: GroupCoach): string {
  if (coach.displayName) return coach.displayName
  return coach.role === 'owner' ? 'Director' : 'Entrenador sin nombre'
}

export function findCoachName(coaches: GroupCoach[], membershipId: string | null): string | null {
  const coach = coaches.find((c) => c.membershipId === membershipId)
  return coach ? coachLabel(coach) : null
}

export function findCourtName(courts: Court[], courtId: string | null): string | null {
  return courts.find((c) => c.id === courtId)?.name ?? null
}
