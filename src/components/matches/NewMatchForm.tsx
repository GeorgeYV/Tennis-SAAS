import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { createMatch, type MatchInput } from '@/services/matches'

import { MatchForm } from './MatchForm'

// basePath: the student's page, "/alumnos/<id>" or "/mi-alumno/<id>".
// backPath: where to return after saving (defaults to basePath).
export function NewMatchForm({
  studentId,
  basePath,
  backPath,
}: {
  studentId: string
  basePath: string
  backPath?: string
}) {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per form: a retry after a lost answer finds the stored match.
  const [matchId] = useState(() => crypto.randomUUID())
  const studentPath = backPath ?? basePath
  // Lets a slow save skip navigation if the user already left.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function handleSubmit(values: MatchInput) {
    if (!membership) return
    await createMatch(membership.academy.id, matchId, studentId, values)
    if (mounted.current) navigate(studentPath, { replace: true })
  }

  return <MatchForm submitLabel="Guardar partido" onSubmit={handleSubmit} onCancel={() => navigate(studentPath)} />
}
