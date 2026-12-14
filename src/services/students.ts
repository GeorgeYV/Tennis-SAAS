import { supabase } from '@/lib/supabase'

export type DominantHand = 'right' | 'left'

export type StudentInput = {
  firstName: string
  lastName: string
  birthDate: string | null // ISO date, YYYY-MM-DD
  dominantHand: DominantHand | null
  level: string | null
  guardianName: string | null
  guardianPhone: string | null
  guardianEmail: string | null
  notes: string | null
}

export type Student = StudentInput & {
  id: string
  isActive: boolean
}

type StudentRow = {
  id: string
  first_name: string
  last_name: string
  birth_date: string | null
  dominant_hand: DominantHand | null
  level: string | null
  guardian_name: string | null
  guardian_phone: string | null
  guardian_email: string | null
  notes: string | null
  is_active: boolean
}

const STUDENT_COLUMNS =
  'id, first_name, last_name, birth_date, dominant_hand, level, guardian_name, guardian_phone, guardian_email, notes, is_active'

const nameCollator = new Intl.Collator('es', { sensitivity: 'base' })

function toStudent(row: StudentRow): Student {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    birthDate: row.birth_date,
    dominantHand: row.dominant_hand,
    level: row.level,
    guardianName: row.guardian_name,
    guardianPhone: row.guardian_phone,
    guardianEmail: row.guardian_email,
    notes: row.notes,
    isActive: row.is_active,
  }
}

function toRow(input: StudentInput) {
  return {
    first_name: input.firstName,
    last_name: input.lastName,
    birth_date: input.birthDate,
    dominant_hand: input.dominantHand,
    level: input.level,
    guardian_name: input.guardianName,
    guardian_phone: input.guardianPhone,
    guardian_email: input.guardianEmail,
    notes: input.notes,
  }
}

// Sorted by last name, then first name. RLS only returns rows to owners and
// coaches of the academy.
export async function listStudents(academyId: string): Promise<Student[]> {
  const { data, error } = await supabase.from('students').select(STUDENT_COLUMNS).eq('academy_id', academyId)
  if (error) throw error
  return (data as StudentRow[])
    .map(toStudent)
    .sort(
      (a, b) => nameCollator.compare(a.lastName, b.lastName) || nameCollator.compare(a.firstName, b.firstName),
    )
}

// Only what the attendance roster needs: no contact details or notes.
export type StudentName = { id: string; firstName: string; lastName: string; isActive: boolean }

export async function listStudentNames(academyId: string): Promise<StudentName[]> {
  const { data, error } = await supabase
    .from('students')
    .select('id, first_name, last_name, is_active')
    .eq('academy_id', academyId)
  if (error) throw error
  return (data as { id: string; first_name: string; last_name: string; is_active: boolean }[])
    .map((r) => ({ id: r.id, firstName: r.first_name, lastName: r.last_name, isActive: r.is_active }))
    .sort(
      (a, b) => nameCollator.compare(a.lastName, b.lastName) || nameCollator.compare(a.firstName, b.firstName),
    )
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns null when the student does not exist, is not visible to the user,
// or the id is not even a valid uuid (e.g. a mistyped URL).
export async function getStudent(academyId: string, studentId: string): Promise<Student | null> {
  if (!UUID_PATTERN.test(studentId)) return null
  const { data, error } = await supabase
    .from('students')
    .select(STUDENT_COLUMNS)
    .eq('academy_id', academyId)
    .eq('id', studentId)
    .maybeSingle()
  if (error) throw error
  return data ? toStudent(data as StudentRow) : null
}

// The caller picks the id once per form and reuses it on every retry. If an
// earlier attempt was stored but its answer was lost, the retry hits the
// primary key and we return the stored student instead of a duplicate.
export async function createStudent(academyId: string, studentId: string, input: StudentInput): Promise<Student> {
  const { data, error } = await supabase
    .from('students')
    .insert({ id: studentId, academy_id: academyId, ...toRow(input) })
    .select(STUDENT_COLUMNS)
    .single()
  if (!error) return toStudent(data as StudentRow)
  if (error.code === '23505' && error.message.includes('students_pkey')) {
    // Stored by an earlier attempt: apply what the form holds now.
    const existing = await getStudent(academyId, studentId)
    if (existing) {
      await updateStudent(academyId, studentId, input)
      return { ...existing, ...input }
    }
  }
  throw error
}

export async function updateStudent(academyId: string, studentId: string, input: StudentInput): Promise<void> {
  await updateOwnStudent(academyId, studentId, toRow(input))
}

// Only owners pass the database check for this change.
export async function setStudentActive(academyId: string, studentId: string, isActive: boolean): Promise<void> {
  await updateOwnStudent(academyId, studentId, { is_active: isActive })
}

// RLS silently skips rows the user may not edit, so an empty result is
// reported as an error instead of a silent success.
async function updateOwnStudent(academyId: string, studentId: string, changes: Partial<StudentRow>): Promise<void> {
  const { data, error } = await supabase
    .from('students')
    .update(changes)
    .eq('academy_id', academyId)
    .eq('id', studentId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: student not updated')
}
