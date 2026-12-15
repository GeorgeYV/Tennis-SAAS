import { supabase } from '@/lib/supabase'

export type PeriodCount = { current: number; previous: number }

export type PendingEvaluation = {
  id: string
  name: string
  lastEvaluatedOn: string | null
}

export type StaffActivity = {
  membershipId: string
  role: 'owner' | 'coach'
  name: string | null
  classes: number
  evaluations: number
  notes: number
}

export type DirectorDashboard = {
  activeStudents: number
  newStudents: PeriodCount
  leftStudents: PeriodCount
  // Percent of marks that were "present", or null with no marks.
  attendanceRate: { current: number | null; previous: number | null }
  openAlerts: number
  pendingEvaluations: { total: number; students: PendingEvaluation[] }
  staff: StaffActivity[]
}

type DashboardRow = {
  students: {
    active: number
    new_current: number
    new_previous: number
    left_current: number
    left_previous: number
  }
  attendance: {
    present_current: number
    marked_current: number
    present_previous: number
    marked_previous: number
  }
  open_alerts: number
  pending_evaluations: {
    total: number
    students: { id: string; first_name: string; last_name: string; last_evaluated_on: string | null }[]
  }
  coaches: {
    membership_id: string
    role: 'owner' | 'coach'
    display_name: string | null
    classes: number
    evaluations: number
    notes: number
  }[]
}

function percent(part: number, total: number): number | null {
  return total === 0 ? null : Math.round((part / total) * 100)
}

// Owner-only metrics for the last 30 days (and the 30 before), computed by
// the database. `today` is the local date, so periods follow the academy's calendar.
export async function getDirectorDashboard(academyId: string, today: string): Promise<DirectorDashboard> {
  const { data, error } = await supabase.rpc('get_director_dashboard', {
    p_academy_id: academyId,
    p_today: today,
    p_time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
  if (error) throw error
  const row = data as DashboardRow
  const { students, attendance } = row
  return {
    activeStudents: students.active,
    newStudents: { current: students.new_current, previous: students.new_previous },
    leftStudents: { current: students.left_current, previous: students.left_previous },
    attendanceRate: {
      current: percent(attendance.present_current, attendance.marked_current),
      previous: percent(attendance.present_previous, attendance.marked_previous),
    },
    openAlerts: row.open_alerts,
    pendingEvaluations: {
      total: row.pending_evaluations.total,
      students: row.pending_evaluations.students.map((s) => ({
        id: s.id,
        name: `${s.first_name} ${s.last_name}`,
        lastEvaluatedOn: s.last_evaluated_on,
      })),
    },
    staff: row.coaches.map((c) => ({
      membershipId: c.membership_id,
      role: c.role,
      name: c.display_name,
      classes: c.classes,
      evaluations: c.evaluations,
      notes: c.notes,
    })),
  }
}
