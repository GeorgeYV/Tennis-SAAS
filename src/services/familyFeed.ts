import { supabase } from '@/lib/supabase'

// A note the staff shared with the family. The author is not shown: family
// accounts cannot read the academy's staff list.
export type SharedNote = {
  id: string
  body: string
  createdAt: string
  sharedAt: string
}

type SharedNoteRow = { id: string; body: string; created_at: string; shared_at: string }

// Newest shared first. RLS only returns shared notes of linked students.
export async function listSharedNotes(academyId: string, studentId: string): Promise<SharedNote[]> {
  const { data, error } = await supabase
    .from('student_notes')
    .select('id, body, created_at, shared_at')
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('shared_with_family', true)
    .order('shared_at', { ascending: false })
  if (error) throw error
  return (data as SharedNoteRow[]).map((row) => ({
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    sharedAt: row.shared_at,
  }))
}

// Number of new items (evaluations, notes, videos) per linked student since
// the family last opened that student's page.
export async function listMyFeedNews(): Promise<Map<string, number>> {
  const { data, error } = await supabase.rpc('list_my_feed_news')
  if (error) throw error
  return new Map((data as { student_id: string; new_count: number }[]).map((row) => [row.student_id, row.new_count]))
}

// Marks the student's feed as seen and returns the previous visit (null the
// first time). Calls within a short time share one answer, so a page that
// loads twice (retry, development double render) still shows "Nuevo".
const recentMarks = new Map<string, { at: number; result: Promise<string | null> }>()

export function markFeedSeen(studentId: string): Promise<string | null> {
  const recent = recentMarks.get(studentId)
  if (recent && Date.now() - recent.at < 60_000) return recent.result
  const result = (async () => {
    const { data, error } = await supabase.rpc('mark_feed_seen', { p_student_id: studentId })
    if (error) throw error
    return data as string | null
  })()
  recentMarks.set(studentId, { at: Date.now(), result })
  // A failed call may be retried right away.
  result.catch(() => recentMarks.delete(studentId))
  return result
}

// True when an item appeared after the previous visit (always on the first).
export function isNew(itemAt: string | null, previousVisit: string | null): boolean {
  if (!itemAt) return false
  return previousVisit === null || new Date(itemAt) > new Date(previousVisit)
}
