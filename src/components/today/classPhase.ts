import type { TodayClass } from './buildTodayClasses'

// Where a class of today stands at the current time (HH:MM, 24 h).
export type ClassPhase = 'done' | 'now' | 'next' | 'later'

export function currentTime(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// Classes are sorted by start time. Only the first class still to start is
// "next" ("Próxima · en 40 min"), so the coach sees which class comes up.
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

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// "en 40 min", "en 2 h", "en 1 h 15 min": time left until a class starts.
export function timeUntil(now: string, start: string): string {
  const left = Math.max(0, toMinutes(start) - toMinutes(now))
  if (left < 60) return `en ${left} min`
  const hours = Math.floor(left / 60)
  const minutes = left % 60
  return minutes === 0 ? `en ${hours} h` : `en ${hours} h ${minutes} min`
}
