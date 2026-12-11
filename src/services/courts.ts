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

const COURT_COLUMNS = 'id, name, surface, is_active'

function toCourt(row: CourtRow): Court {
  return { id: row.id, name: row.name, surface: row.surface, isActive: row.is_active }
}

// Active courts first, then by name. RLS limits rows to the user's academy;
// the academy_id filter keeps results scoped if a user has several academies.
export async function listCourts(academyId: string): Promise<Court[]> {
  const { data, error } = await supabase
    .from('courts')
    .select(COURT_COLUMNS)
    .eq('academy_id', academyId)
    .order('is_active', { ascending: false })
    .order('name', { ascending: true })
  if (error) throw error
  return (data as CourtRow[]).map(toCourt)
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

export async function updateCourt(courtId: string, input: CourtInput): Promise<void> {
  const { error } = await supabase
    .from('courts')
    .update({ name: input.name, surface: input.surface })
    .eq('id', courtId)
  if (error) throw error
}

export async function setCourtActive(courtId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.from('courts').update({ is_active: isActive }).eq('id', courtId)
  if (error) throw error
}
