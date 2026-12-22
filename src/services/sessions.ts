import { supabase } from '@/lib/supabase'

import { UUID_PATTERN } from './students'

export type SessionInput = {
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  courtId: string | null
  coachMembershipId: string | null
}

export type NewSessionInput = SessionInput & { groupId: string }

export type SessionBlock = {
  drillId: string | null
  title: string
  durationMinutes: number
  objective: string | null
}

export type TrainingSession = NewSessionInput & {
  id: string
  blocks: SessionBlock[]
}

type BlockRow = {
  position: number
  drill_id: string | null
  title: string
  duration_minutes: number
  objective: string | null
}

type SessionRow = {
  id: string
  group_id: string
  session_date: string
  start_time: string
  end_time: string
  court_id: string | null
  coach_membership_id: string | null
  session_blocks: BlockRow[]
}

const SESSION_COLUMNS =
  'id, group_id, session_date, start_time, end_time, court_id, coach_membership_id, session_blocks(position, drill_id, title, duration_minutes, objective)'

// Most lists hold a few weeks of classes; the past view shows the latest ones.
const PAST_LIMIT = 100

function toSession(row: SessionRow): TrainingSession {
  return {
    id: row.id,
    groupId: row.group_id,
    date: row.session_date,
    // Postgres returns "17:00:00"; the app works with "17:00".
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    courtId: row.court_id,
    coachMembershipId: row.coach_membership_id,
    blocks: [...row.session_blocks]
      .sort((a, b) => a.position - b.position)
      .map((b) => ({ drillId: b.drill_id, title: b.title, durationMinutes: b.duration_minutes, objective: b.objective })),
  }
}

function toRow(input: SessionInput) {
  return {
    session_date: input.date,
    start_time: input.startTime,
    end_time: input.endTime,
    court_id: input.courtId,
    coach_membership_id: input.coachMembershipId,
  }
}

// Upcoming: from `today` on, earliest first. Past: before `today`, latest first.
export async function listSessions(
  academyId: string,
  when: 'upcoming' | 'past',
  today: string,
): Promise<TrainingSession[]> {
  const query = supabase.from('training_sessions').select(SESSION_COLUMNS).eq('academy_id', academyId)
  const { data, error } =
    when === 'upcoming'
      ? await query.gte('session_date', today).order('session_date').order('start_time')
      : await query
          .lt('session_date', today)
          .order('session_date', { ascending: false })
          .order('start_time', { ascending: false })
          .limit(PAST_LIMIT)
  if (error) throw error
  return (data as SessionRow[]).map(toSession)
}

// The API returns at most this many rows per request.
const PAGE_SIZE = 1000

// All sessions between two dates (YYYY-MM-DD, both included), earliest first.
// Read in pages, so a busy month is never silently cut short.
export async function listSessionsBetween(academyId: string, from: string, to: string): Promise<TrainingSession[]> {
  const rows: SessionRow[] = []
  for (;;) {
    const { data, error } = await supabase
      .from('training_sessions')
      .select(SESSION_COLUMNS)
      .eq('academy_id', academyId)
      .gte('session_date', from)
      .lte('session_date', to)
      .order('session_date')
      .order('start_time')
      .order('id')
      .range(rows.length, rows.length + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data as SessionRow[]))
    if (data.length < PAGE_SIZE) return rows.map(toSession)
  }
}

// All sessions on one date (YYYY-MM-DD), earliest first.
export async function listSessionsOn(academyId: string, date: string): Promise<TrainingSession[]> {
  const { data, error } = await supabase
    .from('training_sessions')
    .select(SESSION_COLUMNS)
    .eq('academy_id', academyId)
    .eq('session_date', date)
    .order('start_time')
  if (error) throw error
  return (data as SessionRow[]).map(toSession)
}

// The session of a group at a date and start time, if it exists.
export async function findSessionAt(
  academyId: string,
  groupId: string,
  date: string,
  startTime: string,
): Promise<TrainingSession | null> {
  const { data, error } = await supabase
    .from('training_sessions')
    .select(SESSION_COLUMNS)
    .eq('academy_id', academyId)
    .eq('group_id', groupId)
    .eq('session_date', date)
    .eq('start_time', startTime)
    .maybeSingle()
  if (error) throw error
  return data ? toSession(data as SessionRow) : null
}

// Returns null when the session does not exist, is not visible, or the id is
// not a valid uuid (e.g. a mistyped URL).
export async function getSession(academyId: string, sessionId: string): Promise<TrainingSession | null> {
  if (!UUID_PATTERN.test(sessionId)) return null
  const { data, error } = await supabase
    .from('training_sessions')
    .select(SESSION_COLUMNS)
    .eq('academy_id', academyId)
    .eq('id', sessionId)
    .maybeSingle()
  if (error) throw error
  return data ? toSession(data as SessionRow) : null
}

// The caller sends a new id on every attempt. Duplicates are prevented by the
// unique (group, date, start time) rule in the database.
export async function createSession(academyId: string, sessionId: string, input: NewSessionInput): Promise<TrainingSession> {
  const { data, error } = await supabase
    .from('training_sessions')
    .insert({ id: sessionId, academy_id: academyId, group_id: input.groupId, ...toRow(input) })
    .select(SESSION_COLUMNS)
    .single()
  if (error) throw error
  return toSession(data as SessionRow)
}

// RLS silently skips rows the user may not edit, so an empty result is
// reported as an error instead of a silent success.
export async function updateSession(academyId: string, sessionId: string, input: SessionInput): Promise<void> {
  const { data, error } = await supabase
    .from('training_sessions')
    .update(toRow(input))
    .eq('academy_id', academyId)
    .eq('id', sessionId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: session not updated')
}

// RLS silently skips rows the user may not delete, so an empty result is an
// error (it is also one if someone else deleted the session first).
export async function deleteSession(academyId: string, sessionId: string): Promise<void> {
  const { data, error } = await supabase
    .from('training_sessions')
    .delete()
    .eq('academy_id', academyId)
    .eq('id', sessionId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: session not deleted')
}

// Replaces the whole plan in one database transaction, in the given order.
export async function saveSessionBlocks(sessionId: string, blocks: SessionBlock[]): Promise<void> {
  const { error } = await supabase.rpc('replace_session_blocks', {
    p_session_id: sessionId,
    p_blocks: blocks.map((b) => ({
      drill_id: b.drillId,
      title: b.title,
      duration_minutes: b.durationMinutes,
      objective: b.objective,
    })),
  })
  if (error) throw error
}
