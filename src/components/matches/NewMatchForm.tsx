import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { createMatch, type MatchInput } from '@/services/matches'

import { MatchForm } from './MatchForm'

export function NewMatchForm({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per form: a retry after a lost answer finds the stored match.
  const [matchId] = useState(() => crypto.randomUUID())
  const studentPath = `/alumnos/${studentId}`

  async function handleSubmit(values: MatchInput) {
    if (!membership) return
    await createMatch(membership.academy.id, matchId, studentId, values)
    navigate(studentPath, { replace: true })
  }

  return <MatchForm submitLabel="Guardar partido" onSubmit={handleSubmit} onCancel={() => navigate(studentPath)} />
}
