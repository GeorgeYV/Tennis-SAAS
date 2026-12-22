// Date helpers for the calendar. Dates are ISO strings (YYYY-MM-DD) and all
// arithmetic is in UTC, so time zones and clock changes never shift a day.

export type DateRange = { from: string; to: string }

const DAY_MS = 86_400_000

const shortFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthFormat = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function toDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

// False for anything that is not a real date, e.g. "2027-02-31" in a URL.
export function isIsoDate(value: string | null): value is string {
  if (!value || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false
  const date = toDate(value)
  return !Number.isNaN(date.getTime()) && toIso(date) === value
}

export function addDays(isoDate: string, days: number): string {
  return toIso(new Date(toDate(isoDate).getTime() + days * DAY_MS))
}

// Monday to Sunday.
export function weekRange(isoDate: string): DateRange {
  const from = addDays(isoDate, -((toDate(isoDate).getUTCDay() + 6) % 7))
  return { from, to: addDays(from, 6) }
}

export function monthRange(isoDate: string): DateRange {
  const date = toDate(isoDate)
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0))
  return { from: `${isoDate.slice(0, 7)}-01`, to: toIso(last) }
}

export function datesInRange({ from, to }: DateRange): string[] {
  const dates: string[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date)
  return dates
}

export function dayOfMonth(isoDate: string): number {
  return Number(isoDate.slice(8))
}

// "21–27 dic" or "28 dic – 3 ene".
export function formatWeek({ from, to }: DateRange): string {
  return shortFormat.formatRange(toDate(from), toDate(to))
}

// "Diciembre de 2026"
export function formatMonth(isoDate: string): string {
  const text = monthFormat.format(toDate(isoDate))
  return text.charAt(0).toUpperCase() + text.slice(1)
}
