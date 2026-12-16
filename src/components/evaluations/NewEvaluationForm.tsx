import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { studentSectionPath } from '@/components/students/studentSections'
import { createEvaluation, type EvaluationInput } from '@/services/evaluations'

import { EvaluationForm } from './EvaluationForm'
import { usePreviousEvaluation } from './usePreviousEvaluation'

export function NewEvaluationForm({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per form: a retry after a lost answer finds the stored evaluation.
  const [evaluationId] = useState(() => crypto.randomUUID())
  const studentPath = studentSectionPath(studentId, 'progreso')
  const previous = usePreviousEvaluation(membership?.academy.id ?? '', studentId)

  async function handleSubmit(values: EvaluationInput) {
    if (!membership) return
    try {
      await createEvaluation(membership.academy.id, evaluationId, studentId, values)
    } catch (err) {
      // An earlier attempt already published it: show what was stored.
      if (err instanceof Error && err.message.includes('Evaluation is published')) {
        navigate(`/alumnos/${studentId}/evaluaciones/${evaluationId}`, { replace: true, state: { alreadyPublished: true } })
        return
      }
      throw err
    }
    navigate(studentPath, { replace: true })
  }

  return <EvaluationForm previous={previous} onSubmit={handleSubmit} onCancel={() => navigate(studentPath)} />
}
