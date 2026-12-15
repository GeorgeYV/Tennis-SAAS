import { supabase } from '@/lib/supabase'

export type StudentNote = {
  id: string
  studentId: string
  sessionId: string | null
  body: string
  sharedWithFamily: boolean
  createdBy: string | null
  // Display name (or role) of the author; null if they left the academy.
  authorName: string | null
  createdAt: string
}

type NoteRow = {
  id: string
  student_id: string
  session_id: string | null
  body: string
  shared_with_family: boolean
  created_by: string | null
  created_at: string
}

// Newest first. For owners and coaches of the academy.
export async function listStudentNotes(academyId: string, studentId: string): Promise<StudentNote[]> {
  const [notes, authors] = await Promise.all([
    supabase
      .from('student_notes')
      .select('id, student_id, session_id, body, shared_with_family, created_by, created_at')
      .eq('academy_id', academyId)
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
    supabase.from('memberships').select('user_id, display_name, role').eq('academy_id', academyId),
  ])
  if (notes.error) throw notes.error
  if (authors.error) throw authors.error
  // The owner may have no display name: show their role instead.
  const names = new Map(
    (authors.data as { user_id: string; display_name: string | null; role: string }[]).map((m) => [
      m.user_id,
      m.display_name || (m.role === 'owner' ? 'Director' : 'Entrenador'),
    ]),
  )
  return (notes.data as NoteRow[]).map((row) => ({
    id: row.id,
    studentId: row.student_id,
    sessionId: row.session_id,
    body: row.body,
    sharedWithFamily: row.shared_with_family,
    createdBy: row.created_by,
    authorName: (row.created_by && names.get(row.created_by)) || null,
    createdAt: row.created_at,
  }))
}

export type NoteInput = {
  studentId: string
  sessionId: string | null
  body: string
  sharedWithFamily: boolean
}

// The caller picks the id once per note and reuses it on every retry. If an
// earlier attempt was stored, the retry hits the primary key: that is a
// success only if it stored this same text, because notes are not edited
// (only their "share with the family" switch, which the retry applies).
export async function createNote(academyId: string, noteId: string, input: NoteInput): Promise<void> {
  const { error } = await supabase.from('student_notes').insert({
    id: noteId,
    academy_id: academyId,
    student_id: input.studentId,
    session_id: input.sessionId,
    body: input.body,
    shared_with_family: input.sharedWithFamily,
  })
  if (!error) return
  if (error.code === '23505' && error.message.includes('student_notes_pkey')) {
    const { data } = await supabase
      .from('student_notes')
      .select('student_id, body, shared_with_family')
      .eq('academy_id', academyId)
      .eq('id', noteId)
      .maybeSingle()
    const stored = data as { student_id: string; body: string; shared_with_family: boolean } | null
    if (stored && stored.student_id === input.studentId && stored.body === input.body) {
      // The switch may have changed between the attempts: apply the latest.
      if (stored.shared_with_family !== input.sharedWithFamily) {
        await setNoteShared(academyId, noteId, input.sharedWithFamily)
      }
      return
    }
    if (stored) throw new Error('Note already saved with other text')
  }
  throw error
}

// The author deletes their own notes; the owner deletes any note. RLS skips
// other rows silently, so an empty result is reported as an error.
export async function deleteNote(academyId: string, noteId: string): Promise<void> {
  const { data, error } = await supabase
    .from('student_notes')
    .delete()
    .eq('academy_id', academyId)
    .eq('id', noteId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: note not deleted')
}

// The author or the owner turns "share with the family" on or off. RLS skips
// other rows silently, so an empty result is reported as an error.
export async function setNoteShared(academyId: string, noteId: string, shared: boolean): Promise<void> {
  const { data, error } = await supabase
    .from('student_notes')
    .update({ shared_with_family: shared })
    .eq('academy_id', academyId)
    .eq('id', noteId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: note not updated')
}
