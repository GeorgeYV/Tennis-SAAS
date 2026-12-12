import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { createSession, type NewSessionInput } from '@/services/sessions'

import { LoadError } from './LoadError'
import { SessionForm } from './SessionForm'
import { useSessionOptions } from './useSessionOptions'

export function NewSessionForm() {
  const { membership } = useSession()
  const navigate = useNavigate()
  const { options, error, retry } = useSessionOptions(membership?.academy.id)
  // One id per form: a retry after a lost answer finds the stored session.
  const [sessionId] = useState(() => crypto.randomUUID())

  async function handleCreate(values: NewSessionInput) {
    if (!membership) return
    const session = await createSession(membership.academy.id, sessionId, values)
    // Go straight to the plan builder.
    navigate(`/entrenamientos/sesiones/${session.id}`, { replace: true })
  }

  if (error) return <LoadError message={error} onRetry={retry} />
  if (!options) return <p className="text-muted-foreground">Cargando grupos…</p>
  return (
    <SessionForm
      options={options}
      submitLabel="Crear y planificar"
      onSubmit={handleCreate}
      onCancel={() => navigate('/entrenamientos')}
    />
  )
}
