import type { Weekday } from '@/services/groups'
import type { SessionBlock } from '@/services/sessions'

const dateFormat = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

// "Lunes, 14 de diciembre" for an ISO date (YYYY-MM-DD).
export function formatSessionDate(isoDate: string): string {
  const text = dateFormat.format(new Date(`${isoDate}T00:00:00Z`))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// ISO weekday (1 = Monday … 7 = Sunday) of an ISO date.
export function weekdayOf(isoDate: string): Weekday {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay()
  return (day === 0 ? 7 : day) as Weekday
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// Length of the class in minutes ("17:00"–"18:00" → 60).
export function minutesBetween(startTime: string, endTime: string): number {
  return toMinutes(endTime) - toMinutes(startTime)
}

export function totalMinutes(blocks: SessionBlock[]): number {
  return blocks.reduce((sum, block) => sum + block.durationMinutes, 0)
}
