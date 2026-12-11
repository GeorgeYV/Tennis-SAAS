import { supabase } from '@/lib/supabase'

export type CourtSurface = 'clay' | 'hard' | 'grass'

export type Court = {
  id: string
  name: string
  surface: CourtSurface
  isActive: boolean
}

export type CourtInput = {
  name: string
  surface: CourtSurface
}

type CourtRow = {
  id: string
  name: string
  surface: CourtSurface
  is_active: boolean
}

const nameCollator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

const COURT_COLUMNS = 'id, name, surface, is_active'

function toCourt(row: CourtRow): Court {
  return { id: row.id, name: row.name, surface: row.surface, isActive: row.is_active }
}

// Active courts first, then by name with numbers in natural order
// ("Cancha 2" before "Cancha 10"). RLS limits rows to the user's academy;
// the academy_id filter keeps results scoped if a user has several academies.
export async function listCourts(academyId: string): Promise<Court[]> {
  const { data, error } = await supabase
    .from('courts')
    .select(COURT_COLUMNS)
    .eq('academy_id', academyId)
  if (error) throw error
  return (data as CourtRow[])
    .map(toCourt)
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || nameCollator.compare(a.name, b.name))
}

export async function createCourt(academyId: string, input: CourtInput): Promise<Court> {
  const { data, error } = await supabase
    .from('courts')
    .insert({ academy_id: academyId, name: input.name, surface: input.surface })
    .select(COURT_COLUMNS)
    .single()
  if (error) throw error
  return toCourt(data as CourtRow)
}

export async function updateCourt(academyId: string, courtId: string, input: CourtInput): Promise<void> {
  await updateOwnCourt(academyId, courtId, { name: input.name, surface: input.surface })
}

export async function setCourtActive(academyId: string, courtId: string, isActive: boolean): Promise<void> {
  await updateOwnCourt(academyId, courtId, { is_active: isActive })
}

// RLS silently skips rows the user may not edit, so an empty result means
// the change was not allowed and must be reported instead of ignored.
async function updateOwnCourt(academyId: string, courtId: string, changes: Partial<CourtRow>): Promise<void> {
  const { data, error } = await supabase
    .from('courts')
    .update(changes)
    .eq('academy_id', academyId)
    .eq('id', courtId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: court not updated')
}
