import { supabase } from '@/lib/supabase'

// Rated areas, in display order. Each key matches a database column.
export const AREA_KEYS = [
  'forehand',
  'backhand',
  'volley',
  'smash',
  'first_serve',
  'second_serve',
  'mobility',
  'endurance',
  'focus',
  'attitude',
] as const

export type AreaKey = (typeof AREA_KEYS)[number]

// 1 to 5, or null when the area was not rated.
export type Scores = Record<AreaKey, number | null>

export type EvaluationInput = {
  evaluatedOn: string // ISO date, YYYY-MM-DD
  scores: Scores
  tags: string[] // "area:tag" keys
  strength: string | null
  nextGoal: string | null
  isPublished: boolean
}

export type Evaluation = EvaluationInput & {
  id: string
  studentId: string
  publishedAt: string | null
  createdAt: string
}

type EvaluationRow = Record<AreaKey, number | null> & {
  id: string
  student_id: string
  evaluated_on: string
  tags: string[]
  strength: string | null
  next_goal: string | null
  is_published: boolean
  published_at: string | null
  created_at: string
}

const COLUMNS = `id, student_id, evaluated_on, ${AREA_KEYS.join(', ')}, tags, strength, next_goal, is_published, published_at, created_at`

function toEvaluation(row: EvaluationRow): Evaluation {
  const scores = Object.fromEntries(AREA_KEYS.map((key) => [key, row[key]])) as Scores
  return {
    id: row.id,
    studentId: row.student_id,
    evaluatedOn: row.evaluated_on,
    scores,
    tags: row.tags,
    strength: row.strength,
    nextGoal: row.next_goal,
    isPublished: row.is_published,
    publishedAt: row.published_at,
    createdAt: row.created_at,
  }
}

function toRow(input: EvaluationInput) {
  return {
    evaluated_on: input.evaluatedOn,
    ...input.scores,
    tags: input.tags,
    strength: input.strength,
    next_goal: input.nextGoal,
    is_published: input.isPublished,
  }
}

// Newest first. Staff see all; family accounts only get published ones (RLS).
export async function listStudentEvaluations(academyId: string, studentId: string): Promise<Evaluation[]> {
  const { data, error } = await supabase
    .from('evaluations')
    .select(COLUMNS)
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .order('evaluated_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as EvaluationRow[]).map(toEvaluation)
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Null when it does not exist, is not visible, or the id is not a uuid.
export async function getEvaluation(academyId: string, evaluationId: string): Promise<Evaluation | null> {
  if (!UUID_PATTERN.test(evaluationId)) return null
  const { data, error } = await supabase
    .from('evaluations')
    .select(COLUMNS)
    .eq('academy_id', academyId)
    .eq('id', evaluationId)
    .maybeSingle()
  if (error) throw error
  return data ? toEvaluation(data as unknown as EvaluationRow) : null
}

// The caller picks the id once per form and reuses it on every retry. If an
// earlier attempt was stored but its answer was lost, the retry hits the
// primary key: we then apply the form to the stored draft instead.
export async function createEvaluation(
  academyId: string,
  evaluationId: string,
  studentId: string,
  input: EvaluationInput,
): Promise<void> {
  const { error } = await supabase
    .from('evaluations')
    .insert({ id: evaluationId, academy_id: academyId, student_id: studentId, ...toRow(input) })
  if (!error) return
  if (error.code === '23505' && error.message.includes('evaluations_pkey')) {
    const existing = await getEvaluation(academyId, evaluationId)
    // Only an earlier attempt of this same form counts (same student).
    if (existing && existing.studentId !== studentId) throw error
    // Already published by the earlier attempt: a success only if nothing
    // changed since, because a published evaluation cannot be edited.
    if (existing?.isPublished) {
      if (sameContent(existing, input)) return
      throw new Error('Evaluation is published')
    }
    if (existing) return updateEvaluation(academyId, studentId, evaluationId, input)
  }
  throw error
}

function sameContent(stored: Evaluation, input: EvaluationInput): boolean {
  return (
    stored.isPublished === input.isPublished &&
    stored.evaluatedOn === input.evaluatedOn &&
    AREA_KEYS.every((key) => stored.scores[key] === input.scores[key]) &&
    stored.tags.length === input.tags.length &&
    stored.tags.every((tag, i) => tag === input.tags[i]) &&
    stored.strength === input.strength &&
    stored.nextGoal === input.nextGoal
  )
}

// Only drafts can change (the database rejects edits to published ones).
// RLS silently skips rows the user may not edit, so an empty result is
// reported as an error instead of a silent success.
// studentId pins the row to the student the user is looking at.
export async function updateEvaluation(
  academyId: string,
  studentId: string,
  evaluationId: string,
  input: EvaluationInput,
): Promise<void> {
  const { data, error } = await supabase
    .from('evaluations')
    .update(toRow(input))
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', evaluationId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: evaluation not updated')
}

// Coaches may delete drafts; owners may delete any evaluation.
// isPublished is the state the user saw: if someone published the draft in
// the meantime, nothing is deleted and the caller reloads.
export async function deleteEvaluation(
  academyId: string,
  studentId: string,
  evaluationId: string,
  isPublished: boolean,
): Promise<void> {
  const { data, error } = await supabase
    .from('evaluations')
    .delete()
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', evaluationId)
    .eq('is_published', isPublished)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: evaluation not deleted')
}
