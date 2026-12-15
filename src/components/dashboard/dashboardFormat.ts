const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value}\u00a0%`
}

// ISO date (YYYY-MM-DD) as "3 dic 2026".
export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`))
}
