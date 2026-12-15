import { supabase } from '@/lib/supabase'
import type { CourtSurface } from '@/services/courts'

export type MatchResult = 'won' | 'lost'
export type MatchEnding = 'completed' | 'retired' | 'walkover'

// Games of one set: the student's and the opponent's.
export type SetScore = { player: number; opponent: number }

export type MatchInput = {
  playedOn: string
  tournament: string | null
  opponent: string
  surface: CourtSurface
  result: MatchResult
  ending: MatchEnding
  sets: SetScore[]
  toImprove: string | null
}

export type Match = MatchInput & {
  id: string
  studentId: string
  createdBy: string | null
  // Recorded by a family account (only that account edits it).
  recordedByFamily: boolean
  createdAt: string
}

type MatchRow = {
  id: string
  student_id: string
  played_on: string
  tournament: string | null
  opponent: string
  surface: CourtSurface
  result: MatchResult
  ending: MatchEnding
  player_games: number[]
  opponent_games: number[]
  to_improve: string | null
  created_by: string | null
  recorded_by_family: boolean
  created_at: string
}

const COLUMNS =
  'id, student_id, played_on, tournament, opponent, surface, result, ending, player_games, opponent_games, to_improve, created_by, recorded_by_family, created_at'

function toMatch(row: MatchRow): Match {
  return {
    id: row.id,
    studentId: row.student_id,
    playedOn: row.played_on,
    tournament: row.tournament,
    opponent: row.opponent,
    surface: row.surface,
    result: row.result,
    ending: row.ending,
    sets: row.player_games.map((player, i) => ({ player, opponent: row.opponent_games[i] ?? 0 })),
    toImprove: row.to_improve,
    createdBy: row.created_by,
    recordedByFamily: row.recorded_by_family,
    createdAt: row.created_at,
  }
}

function toRow(input: MatchInput) {
  return {
    played_on: input.playedOn,
    tournament: input.tournament,
    opponent: input.opponent,
    surface: input.surface,
    result: input.result,
    ending: input.ending,
    player_games: input.sets.map((set) => set.player),
    opponent_games: input.sets.map((set) => set.opponent),
    to_improve: input.toImprove,
  }
}

// Newest first. RLS returns rows to the academy's staff and to linked families.
export async function listStudentMatches(academyId: string, studentId: string): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select(COLUMNS)
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .order('played_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as MatchRow[]).map(toMatch)
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Null when it does not exist, is not visible, or the id is not a uuid.
export async function getMatch(academyId: string, matchId: string): Promise<Match | null> {
  if (!UUID_PATTERN.test(matchId)) return null
  const { data, error } = await supabase.from('matches').select(COLUMNS).eq('academy_id', academyId).eq('id', matchId).maybeSingle()
  if (error) throw error
  return data ? toMatch(data as MatchRow) : null
}

// The caller picks the id once per form and reuses it on every retry. If an
// earlier attempt was stored but its answer was lost, the retry hits the
// primary key: we then apply the form to the stored match instead.
export async function createMatch(academyId: string, matchId: string, studentId: string, input: MatchInput): Promise<void> {
  const { error } = await supabase
    .from('matches')
    .insert({ id: matchId, academy_id: academyId, student_id: studentId, ...toRow(input) })
  if (!error) return
  // A lost answer, then a retry: the id is taken, or the student was
  // deactivated meanwhile (which blocks new rows but not stored ones).
  const retried = error.code === '23505' && error.message.includes('matches_pkey')
  if (retried || error.message.includes('Student is not active')) {
    const existing = await getMatch(academyId, matchId)
    // Only an earlier attempt of this same form counts (same student).
    if (existing && existing.studentId === studentId) return updateMatch(academyId, studentId, matchId, input)
  }
  throw error
}

// RLS skips rows the user cannot change, so an empty result is an error.
export async function updateMatch(academyId: string, studentId: string, matchId: string, input: MatchInput): Promise<void> {
  const { data, error } = await supabase
    .from('matches')
    .update(toRow(input))
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', matchId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Match not found')
}

// Staff: the author deletes their own, the owner any, and any owner or coach
// a family-recorded one. Families delete only the ones they recorded.
export async function deleteMatch(academyId: string, studentId: string, matchId: string): Promise<void> {
  const { data, error } = await supabase
    .from('matches')
    .delete()
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', matchId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: match not deleted')
}
