const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' })
const priceFormat = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

// Timestamp as "15 de enero de 2027" in the device's time zone.
export function formatDay(timestamp: string): string {
  return dateFormat.format(new Date(timestamp))
}

export function formatPrice(pen: number): string {
  return `S/ ${priceFormat.format(pen)}`
}

// Whole days left until the timestamp (0 if it already passed).
export function daysUntil(timestamp: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(timestamp).getTime() - now) / 86_400_000))
}
