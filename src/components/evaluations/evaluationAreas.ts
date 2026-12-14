import type { AreaKey } from '@/services/evaluations'

export const AREA_LABELS: Record<AreaKey, string> = {
  forehand: 'Derecha',
  backhand: 'Revés',
  volley: 'Volea',
  smash: 'Remate',
  first_serve: 'Primer saque',
  second_serve: 'Segundo saque',
  mobility: 'Movilidad',
  endurance: 'Resistencia',
  focus: 'Concentración',
  attitude: 'Actitud',
}

// Short labels for the radar chart, where space is tight.
export const AREA_SHORT_LABELS: Record<AreaKey, string> = {
  ...AREA_LABELS,
  first_serve: '1er saque',
  second_serve: '2º saque',
  focus: 'Concentr.',
}

export const SECTIONS: { title: string; areas: AreaKey[] }[] = [
  { title: 'Técnica', areas: ['forehand', 'backhand', 'volley', 'smash', 'first_serve', 'second_serve'] },
  { title: 'Físico y mental', areas: ['mobility', 'endurance', 'focus', 'attitude'] },
]

export const SCORE_LABELS: Record<number, string> = {
  1: 'Necesita mucho trabajo',
  2: 'En desarrollo',
  3: 'Correcto',
  4: 'Bueno',
  5: 'Excelente',
}

// Quick improvement tags per stroke. Stored as "area:tag" keys, so a label
// can be reworded here without touching saved evaluations.
const GROUNDSTROKE_TAGS: Record<string, string> = {
  late_preparation: 'Preparación tardía',
  grip: 'Empuñadura',
  footwork: 'Juego de pies',
  contact_point: 'Punto de impacto',
  follow_through: 'Terminación',
  balance: 'Equilibrio',
}

const SERVE_TAGS: Record<string, string> = {
  toss: 'Lanzamiento de bola',
  grip: 'Empuñadura',
  rhythm: 'Ritmo',
  leg_drive: 'Impulso de piernas',
  follow_through: 'Terminación',
  consistency: 'Regularidad',
}

export const AREA_TAGS: Partial<Record<AreaKey, Record<string, string>>> = {
  forehand: GROUNDSTROKE_TAGS,
  backhand: GROUNDSTROKE_TAGS,
  volley: {
    split_step: 'Split step',
    grip: 'Empuñadura',
    short_backswing: 'Armado corto',
    contact_point: 'Impacto delante',
    footwork: 'Juego de pies',
  },
  smash: {
    early_turn: 'Giro temprano',
    positioning: 'Ubicación bajo la bola',
    contact_point: 'Punto de impacto',
    follow_through: 'Terminación',
  },
  first_serve: SERVE_TAGS,
  second_serve: SERVE_TAGS,
}

export function tagKey(area: AreaKey, tag: string): string {
  return `${area}:${tag}`
}

// "Derecha: Empuñadura". Unknown keys (e.g. a tag removed from the list)
// still show their raw text instead of disappearing.
export function tagLabel(key: string): string {
  const [area, tag] = key.split(':') as [AreaKey, string]
  const label = AREA_TAGS[area]?.[tag]
  return label ? `${AREA_LABELS[area]}: ${label}` : key
}

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// Falls back to the raw text so one odd date never breaks the page.
export function formatEvaluationDate(isoDate: string): string {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? isoDate : dateFormat.format(date)
}

// Today's date in the user's time zone, as YYYY-MM-DD.
export function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
