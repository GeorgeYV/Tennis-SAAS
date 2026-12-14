import type { MatchEnding, MatchResult, SetScore } from '@/services/matches'

export const RESULT_LABELS: Record<MatchResult, string> = {
  won: 'Ganó',
  lost: 'Perdió',
}

export const ENDING_LABELS: Record<MatchEnding, string> = {
  completed: 'Completo',
  retired: 'Retiro',
  walkover: 'W.O. (sin jugar)',
}

export const ENDINGS: MatchEnding[] = ['completed', 'retired', 'walkover']

// Score from the student's side, e.g. "6-4 3-6 10-8".
export function formatScore(sets: SetScore[], ending: MatchEnding): string {
  if (ending === 'walkover') return 'W.O.'
  const score = sets.map((set) => `${set.player}-${set.opponent}`).join(' ')
  return ending === 'retired' ? `${score} (ret.)` : score
}

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// Falls back to the raw text so one odd date never breaks the page.
export function formatMatchDate(isoDate: string): string {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? isoDate : dateFormat.format(date)
}

// Today's date in the user's time zone, as YYYY-MM-DD.
export function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
