import type { TodayClass } from './buildTodayClasses'

// Where a class of today stands at the current time (HH:MM, 24 h).
export type ClassPhase = 'done' | 'now' | 'next' | 'later'

export function currentTime(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// Classes are sorted by start time. Only the first class still to start is
// "next", so the coach sees at a glance which card comes up.
export function classPhases(classes: TodayClass[], now: string): Map<string, ClassPhase> {
  const phases = new Map<string, ClassPhase>()
  let nextFound = false
  for (const item of classes) {
    if (item.endTime <= now) phases.set(item.key, 'done')
    else if (item.startTime <= now) phases.set(item.key, 'now')
    else if (!nextFound) {
      phases.set(item.key, 'next')
      nextFound = true
    } else phases.set(item.key, 'later')
  }
  return phases
}
