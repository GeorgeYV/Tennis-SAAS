import type { CourtSurface } from '@/services/courts'

export const SURFACE_LABELS: Record<CourtSurface, string> = {
  clay: 'Arcilla',
  hard: 'Dura',
  grass: 'Césped',
}

export const SURFACES: CourtSurface[] = ['clay', 'hard', 'grass']
