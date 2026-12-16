import { useEffect, useState } from 'react'

import { listStudentEvaluations, type Evaluation } from '@/services/evaluations'

// The student's latest published evaluation, shown as "Anterior: 3" while
// scoring a new one. Null while loading, when there is none or if loading
// fails (it is only a hint, so the form works without it).
export function usePreviousEvaluation(academyId: string, studentId: string, excludeId?: string): Evaluation | null {
  const [previous, setPrevious] = useState<Evaluation | null>(null)
  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listStudentEvaluations(academyId, studentId)
      .then((rows) => {
        if (!cancelled) setPrevious(rows.find((row) => row.isPublished && row.id !== excludeId) ?? null)
      })
      .catch(() => {
        if (!cancelled) setPrevious(null)
      })
    return () => {
      cancelled = true
    }
  }, [academyId, studentId, excludeId])
  return previous
}
