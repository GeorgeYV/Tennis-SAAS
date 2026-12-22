import { useNavigate, useSearchParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { createSession, type NewSessionInput } from '@/services/sessions'

import { LoadError } from './LoadError'
import { SessionForm } from './SessionForm'
import { defaultsFromParams } from './sessionDefaults'
import { useReturnPath } from './useReturnPath'
import { useSessionOptions } from './useSessionOptions'

export function NewSessionForm() {
  const { membership } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const back = useReturnPath()
  const { options, error, retry } = useSessionOptions(membership?.academy.id)

  async function handleCreate(values: NewSessionInput) {
    if (!membership) return
    // A fresh id per attempt, so a deleted session's id is never reused. If an
    // earlier attempt was stored, the one-class-per-group-and-time rule
    // rejects the retry with a clear message instead of making a duplicate.
    const session = await createSession(membership.academy.id, crypto.randomUUID(), values)
    // Go straight to the plan builder.
    navigate(`/entrenamientos/sesiones/${session.id}`, { replace: true, state: back.state })
  }

  if (error) return <LoadError message={error} onRetry={retry} />
  if (!options) return <p className="text-muted-foreground">Cargando grupos…</p>
  return (
    <SessionForm
      options={options}
      defaults={defaultsFromParams(params, options)}
      submitLabel="Crear y planificar"
      onSubmit={handleCreate}
      onCancel={() => navigate(back.to)}
    />
  )
}
