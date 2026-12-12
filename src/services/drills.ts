import { supabase } from '@/lib/supabase'

import { UUID_PATTERN } from './students'

export type DrillFocus = 'technical' | 'tactical' | 'physical' | 'mental'

export type DrillInput = {
  name: string
  focus: DrillFocus
  durationMinutes: number
  description: string | null
}

export type Drill = DrillInput & {
  id: string
  isActive: boolean
}

type DrillRow = {
  id: string
  name: string
  focus: DrillFocus
  duration_minutes: number
  description: string | null
  is_active: boolean
}

const DRILL_COLUMNS = 'id, name, focus, duration_minutes, description, is_active'

const nameCollator = new Intl.Collator('es', { sensitivity: 'base' })

function toDrill(row: DrillRow): Drill {
  return {
    id: row.id,
    name: row.name,
    focus: row.focus,
    durationMinutes: row.duration_minutes,
    description: row.description,
    isActive: row.is_active,
  }
}

function toRow(input: DrillInput) {
  return {
    name: input.name,
    focus: input.focus,
    duration_minutes: input.durationMinutes,
    description: input.description,
  }
}

// Sorted by name. RLS only returns rows to owners and coaches of the academy.
export async function listDrills(academyId: string): Promise<Drill[]> {
  const { data, error } = await supabase.from('drills').select(DRILL_COLUMNS).eq('academy_id', academyId)
  if (error) throw error
  return (data as DrillRow[]).map(toDrill).sort((a, b) => nameCollator.compare(a.name, b.name))
}

// Returns null when the drill does not exist, is not visible, or the id is
// not a valid uuid (e.g. a mistyped URL).
export async function getDrill(academyId: string, drillId: string): Promise<Drill | null> {
  if (!UUID_PATTERN.test(drillId)) return null
  const { data, error } = await supabase
    .from('drills')
    .select(DRILL_COLUMNS)
    .eq('academy_id', academyId)
    .eq('id', drillId)
    .maybeSingle()
  if (error) throw error
  return data ? toDrill(data as DrillRow) : null
}

// The caller picks the id once per form and reuses it on every retry. If an
// earlier attempt was stored but its answer was lost, the retry hits the
// primary key and we return the stored drill as it is now (someone may have
// edited it since), instead of making a duplicate or replaying old values.
export async function createDrill(academyId: string, drillId: string, input: DrillInput): Promise<Drill> {
  const { data, error } = await supabase
    .from('drills')
    .insert({ id: drillId, academy_id: academyId, ...toRow(input) })
    .select(DRILL_COLUMNS)
    .single()
  if (!error) return toDrill(data as DrillRow)
  if (error.code === '23505' && error.message.includes('drills_pkey')) {
    const existing = await getDrill(academyId, drillId)
    if (existing) return existing
  }
  throw error
}

export async function updateDrill(academyId: string, drillId: string, input: DrillInput): Promise<void> {
  await updateOwnDrill(academyId, drillId, toRow(input))
}

// Only owners pass the database check for this change.
export async function setDrillActive(academyId: string, drillId: string, isActive: boolean): Promise<void> {
  await updateOwnDrill(academyId, drillId, { is_active: isActive })
}

// RLS silently skips rows the user may not edit, so an empty result is
// reported as an error instead of a silent success.
async function updateOwnDrill(academyId: string, drillId: string, changes: Partial<DrillRow>): Promise<void> {
  const { data, error } = await supabase
    .from('drills')
    .update(changes)
    .eq('academy_id', academyId)
    .eq('id', drillId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: drill not updated')
}
