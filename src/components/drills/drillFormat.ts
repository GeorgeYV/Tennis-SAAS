import type { DrillFocus } from '@/services/drills'

export const FOCUS_ORDER: DrillFocus[] = ['technical', 'tactical', 'physical', 'mental']

export const FOCUS_LABELS: Record<DrillFocus, string> = {
  technical: 'Técnico',
  tactical: 'Táctico',
  physical: 'Físico',
  mental: 'Mental',
}

export function minutesLabel(minutes: number): string {
  return `${minutes} min`
}
