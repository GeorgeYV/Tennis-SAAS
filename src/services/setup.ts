import { supabase } from '@/lib/supabase'

export type SetupProgress = {
  courts: number
  coaches: number
  students: number
  // Groups that have at least one weekly class.
  scheduledGroups: number
}

async function countRows(table: string, academyId: string, extra?: Record<string, string | boolean>): Promise<number> {
  let query = supabase.from(table).select('*', { count: 'exact', head: true }).eq('academy_id', academyId)
  for (const [column, value] of Object.entries(extra ?? {})) query = query.eq(column, value)
  const { count, error } = await query
  if (error) throw error
  return count ?? 0
}

// What a new academy has set up so far, for the "Primeros pasos" card.
// Only counts rows; RLS limits every query to the user's own academy.
export async function getSetupProgress(academyId: string): Promise<SetupProgress> {
  const [courts, coaches, students, schedules] = await Promise.all([
    countRows('courts', academyId, { is_active: true }),
    countRows('memberships', academyId, { role: 'coach' }),
    countRows('students', academyId, { is_active: true }),
    supabase.from('group_schedules').select('group_id').eq('academy_id', academyId),
  ])
  if (schedules.error) throw schedules.error
  const scheduledGroups = new Set((schedules.data as { group_id: string }[]).map((row) => row.group_id)).size
  return { courts, coaches, students, scheduledGroups }
}
