import { supabase } from '@/lib/supabase'

import { UUID_PATTERN } from './students'

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7 // 1 = Monday

export type GroupSchedule = {
  id: string
  weekday: Weekday
  startTime: string // HH:MM
  endTime: string // HH:MM
}

export type GroupInput = {
  name: string
  coachMembershipId: string | null
  courtId: string | null
}

export type Group = GroupInput & {
  id: string
  isActive: boolean
  schedules: GroupSchedule[]
  studentIds: string[]
}

export type GroupCoach = {
  membershipId: string
  role: 'owner' | 'coach'
  displayName: string | null
}

type ScheduleRow = { id: string; weekday: Weekday; start_time: string; end_time: string }
type GroupRow = {
  id: string
  name: string
  coach_membership_id: string | null
  court_id: string | null
  is_active: boolean
  group_schedules: ScheduleRow[]
  group_students: { student_id: string }[]
}

const GROUP_COLUMNS =
  'id, name, coach_membership_id, court_id, is_active, group_schedules(id, weekday, start_time, end_time), group_students(student_id)'

const nameCollator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

// Postgres returns "17:00:00"; the app works with "17:00".
function toSchedule(row: ScheduleRow): GroupSchedule {
  return { id: row.id, weekday: row.weekday, startTime: row.start_time.slice(0, 5), endTime: row.end_time.slice(0, 5) }
}

function bySlot(a: GroupSchedule, b: GroupSchedule): number {
  return a.weekday - b.weekday || a.startTime.localeCompare(b.startTime)
}

function toGroup(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    coachMembershipId: row.coach_membership_id,
    courtId: row.court_id,
    isActive: row.is_active,
    schedules: row.group_schedules.map(toSchedule).sort(bySlot),
    studentIds: row.group_students.map((s) => s.student_id),
  }
}

function toRow(input: GroupInput) {
  return { name: input.name, coach_membership_id: input.coachMembershipId, court_id: input.courtId }
}

export type GroupSlots = Pick<Group, 'id' | 'courtId' | 'isActive' | 'schedules'>

// Only what court occupancy needs (no names or rosters). RLS: staff only.
export async function listGroupSlots(academyId: string): Promise<GroupSlots[]> {
  const { data, error } = await supabase
    .from('groups')
    .select('id, court_id, is_active, group_schedules(id, weekday, start_time, end_time)')
    .eq('academy_id', academyId)
  if (error) throw error
  return (data as Pick<GroupRow, 'id' | 'court_id' | 'is_active' | 'group_schedules'>[]).map((row) => ({
    id: row.id,
    courtId: row.court_id,
    isActive: row.is_active,
    schedules: row.group_schedules.map(toSchedule),
  }))
}

// Active groups first, then by name. RLS only returns rows to staff.
export async function listGroups(academyId: string): Promise<Group[]> {
  const { data, error } = await supabase.from('groups').select(GROUP_COLUMNS).eq('academy_id', academyId)
  if (error) throw error
  return (data as GroupRow[])
    .map(toGroup)
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || nameCollator.compare(a.name, b.name))
}

export async function getGroup(academyId: string, groupId: string): Promise<Group | null> {
  if (!UUID_PATTERN.test(groupId)) return null
  const { data, error } = await supabase
    .from('groups')
    .select(GROUP_COLUMNS)
    .eq('academy_id', academyId)
    .eq('id', groupId)
    .maybeSingle()
  if (error) throw error
  return data ? toGroup(data as GroupRow) : null
}

export type GroupRef = Pick<Group, 'id' | 'name'>

// Active groups a student belongs to, by name. RLS: staff only.
export async function listStudentGroups(academyId: string, studentId: string): Promise<GroupRef[]> {
  const { data, error } = await supabase
    .from('groups')
    .select('id, name, group_students!inner(student_id)')
    .eq('academy_id', academyId)
    .eq('is_active', true)
    .eq('group_students.student_id', studentId)
  if (error) throw error
  return (data as { id: string; name: string }[])
    .map((row) => ({ id: row.id, name: row.name }))
    .sort((a, b) => nameCollator.compare(a.name, b.name))
}

// Owners and coaches can lead a group.
export async function listGroupCoaches(academyId: string): Promise<GroupCoach[]> {
  const { data, error } = await supabase
    .from('memberships')
    .select('id, role, display_name')
    .eq('academy_id', academyId)
    .in('role', ['owner', 'coach'])
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data as { id: string; role: 'owner' | 'coach'; display_name: string | null }[]).map((row) => ({
    membershipId: row.id,
    role: row.role,
    displayName: row.display_name,
  }))
}

// The caller picks the id once per form and reuses it on every retry, so a
// retry after a lost answer returns the stored group instead of a duplicate.
export async function createGroup(academyId: string, groupId: string, input: GroupInput): Promise<Group> {
  const { data, error } = await supabase
    .from('groups')
    .insert({ id: groupId, academy_id: academyId, ...toRow(input) })
    .select(GROUP_COLUMNS)
    .single()
  if (!error) return toGroup(data as GroupRow)
  if (error.code === '23505' && error.message.includes('groups_pkey')) {
    // Stored by an earlier attempt: apply what the form holds now.
    const existing = await getGroup(academyId, groupId)
    if (existing) {
      await updateGroup(academyId, groupId, input)
      return { ...existing, ...input }
    }
  }
  throw error
}

export async function updateGroup(academyId: string, groupId: string, input: GroupInput): Promise<void> {
  await updateOwnGroup(academyId, groupId, toRow(input))
}

export async function setGroupActive(academyId: string, groupId: string, isActive: boolean): Promise<void> {
  await updateOwnGroup(academyId, groupId, { is_active: isActive })
}

// RLS skips rows the user may not change without an error, so an empty
// result is reported as a failure.
async function updateOwnGroup(academyId: string, groupId: string, values: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase
    .from('groups')
    .update(values)
    .eq('academy_id', academyId)
    .eq('id', groupId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: group not updated')
}

export async function addSchedule(
  academyId: string,
  groupId: string,
  slot: Omit<GroupSchedule, 'id'>,
): Promise<void> {
  const { error } = await supabase.from('group_schedules').insert({
    academy_id: academyId,
    group_id: groupId,
    weekday: slot.weekday,
    start_time: slot.startTime,
    end_time: slot.endTime,
  })
  if (error) throw error
}

// Removing something already gone is not an error; the reload that follows
// shows the real state.
export async function removeSchedule(academyId: string, scheduleId: string): Promise<void> {
  const { error } = await supabase
    .from('group_schedules')
    .delete()
    .eq('academy_id', academyId)
    .eq('id', scheduleId)
  if (error) throw error
}

// Adding a student who is already in the group is not an error.
export async function addGroupStudent(academyId: string, groupId: string, studentId: string): Promise<void> {
  const { error } = await supabase
    .from('group_students')
    .insert({ academy_id: academyId, group_id: groupId, student_id: studentId })
  if (error && !(error.code === '23505' && error.message.includes('group_students_pkey'))) throw error
}

export async function removeGroupStudent(academyId: string, groupId: string, studentId: string): Promise<void> {
  const { error } = await supabase
    .from('group_students')
    .delete()
    .eq('academy_id', academyId)
    .eq('group_id', groupId)
    .eq('student_id', studentId)
  if (error) throw error
}
