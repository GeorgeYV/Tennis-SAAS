import type { DominantHand, Student } from '@/services/students'

export const HAND_LABELS: Record<DominantHand, string> = {
  right: 'Diestro',
  left: 'Zurdo',
}

export function fullName(student: Pick<Student, 'firstName' | 'lastName'>): string {
  return `${student.firstName} ${student.lastName}`
}

// Age in whole years from an ISO date (YYYY-MM-DD), or null if unknown.
export function ageFromBirthDate(birthDate: string | null, today = new Date()): number | null {
  if (!birthDate) return null
  const [year, month, day] = birthDate.split('-').map(Number)
  let age = today.getFullYear() - year
  const beforeBirthday = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  if (beforeBirthday) age -= 1
  return age >= 0 ? age : null
}

// Today's date as YYYY-MM-DD in the device's local time zone.
export function todayIsoDate(today = new Date()): string {
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

// Lowercase without accents, for search ("José" matches "jose").
export function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}
