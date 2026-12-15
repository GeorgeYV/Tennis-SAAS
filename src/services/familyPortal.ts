import { supabase } from '@/lib/supabase'

import type { AttendanceStatus } from './attendance'
import type { Weekday } from './groups'

// One weekly class of a student linked to the signed-in family account.
export type MyScheduleSlot = {
  studentId: string
  groupName: string
  weekday: Weekday
  startTime: string // HH:MM
  endTime: string // HH:MM
  courtName: string | null
  coachName: string | null
}

// One attendance mark of a linked student.
export type MyAttendanceMark = {
  sessionId: string
  sessionDate: string // YYYY-MM-DD
  startTime: string // HH:MM
  groupName: string
  status: AttendanceStatus
}

type ScheduleRow = {
  student_id: string
  group_name: string
  weekday: Weekday
  start_time: string
  end_time: string
  court_name: string | null
  coach_name: string | null
}

type AttendanceRow = { session_id: string; session_date: string; start_time: string; group_name: string; status: AttendanceStatus }

// Postgres returns "HH:MM:SS"; the app shows "HH:MM".
const toHourMinute = (time: string) => time.slice(0, 5)

// Both functions only return rows of students linked to the signed-in account.
export async function listMySchedules(): Promise<MyScheduleSlot[]> {
  const { data, error } = await supabase.rpc('list_my_schedules')
  if (error) throw error
  return (data as ScheduleRow[]).map((row) => ({
    studentId: row.student_id,
    groupName: row.group_name,
    weekday: row.weekday,
    startTime: toHourMinute(row.start_time),
    endTime: toHourMinute(row.end_time),
    courtName: row.court_name,
    coachName: row.coach_name,
  }))
}

export async function listMyAttendance(studentId: string, limit = 30): Promise<MyAttendanceMark[]> {
  const { data, error } = await supabase.rpc('list_my_attendance', { p_student_id: studentId, p_limit: limit })
  if (error) throw error
  return (data as AttendanceRow[]).map((row) => ({
    sessionId: row.session_id,
    sessionDate: row.session_date,
    startTime: toHourMinute(row.start_time),
    groupName: row.group_name,
    status: row.status,
  }))
}
