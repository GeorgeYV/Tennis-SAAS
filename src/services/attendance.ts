import { supabase } from '@/lib/supabase'

export type AttendanceStatus = 'present' | 'absent' | 'excused'

export type AttendanceAlert = {
  id: string
  createdAt: string
  studentId: string
  studentName: string
  groupName: string
}

// Marks of one session, by student id. RLS only returns rows to staff.
export async function listAttendance(sessionId: string): Promise<Map<string, AttendanceStatus>> {
  const { data, error } = await supabase.from('attendance').select('student_id, status').eq('session_id', sessionId)
  if (error) throw error
  return new Map((data as { student_id: string; status: AttendanceStatus }[]).map((r) => [r.student_id, r.status]))
}

// How many students have a mark in each session (for "5/6" on Today's cards).
export async function countMarksBySession(sessionIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (sessionIds.length === 0) return counts
  const { data, error } = await supabase.from('attendance').select('session_id').in('session_id', sessionIds)
  if (error) throw error
  for (const row of data as { session_id: string }[]) counts.set(row.session_id, (counts.get(row.session_id) ?? 0) + 1)
  return counts
}

// Inserts or changes one mark. The database opens the 3-absences alert.
// With onlyIfUnmarked, an existing mark (e.g. from a colleague) is kept.
export async function setAttendance(
  sessionId: string,
  studentId: string,
  status: AttendanceStatus,
  onlyIfUnmarked = false,
): Promise<void> {
  const { error } = await supabase.rpc('set_attendance', {
    p_session_id: sessionId,
    p_student_id: studentId,
    p_status: status,
    p_only_if_unmarked: onlyIfUnmarked,
  })
  if (error) throw error
}

type AlertRow = {
  id: string
  created_at: string
  student_id: string
  student: { first_name: string; last_name: string } | null
  group: { name: string } | null
}

// Open alerts, newest first. RLS only returns them to owners.
export async function listOpenAlerts(academyId: string): Promise<AttendanceAlert[]> {
  const { data, error } = await supabase
    .from('attendance_alerts')
    .select('id, created_at, student_id, student:students(first_name, last_name), group:groups(name)')
    .eq('academy_id', academyId)
    .is('resolved_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as AlertRow[]).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    studentId: row.student_id,
    studentName: row.student ? `${row.student.first_name} ${row.student.last_name}` : 'Alumno',
    groupName: row.group?.name ?? 'Grupo',
  }))
}

export async function resolveAlert(alertId: string): Promise<void> {
  const { error } = await supabase.rpc('resolve_attendance_alert', { p_alert_id: alertId })
  if (error) throw error
}
