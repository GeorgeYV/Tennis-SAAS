import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { findCoachName, findCourtName } from '@/components/groups/groupFormat'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { listDrills, type Drill } from '@/services/drills'
import { deleteSession, getSession, updateSession, type NewSessionInput, type TrainingSession } from '@/services/sessions'

import { LoadError } from './LoadError'
import { PlanBuilder } from './PlanBuilder'
import { SessionForm } from './SessionForm'
import { formatSessionDate } from './sessionFormat'
import { useReturnPath } from './useReturnPath'
import { useSessionOptions } from './useSessionOptions'

// undefined = loading, null = not found.
type Loaded = TrainingSession | null | undefined

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const navigate = useNavigate()
  const back = useReturnPath()
  const { options, error: optionsError, retry: retryOptions } = useSessionOptions(academyId)
  const [session, setSession] = useState<Loaded>(undefined)
  const [drills, setDrills] = useState<Drill[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const id = ++requestId.current
    try {
      const [row, library] = await Promise.all([getSession(academyId, sessionId), listDrills(academyId)])
      if (id !== requestId.current) return
      setSession(row)
      setDrills(library)
      setLoadError(null)
    } catch (err) {
      if (id === requestId.current) setLoadError(toSpanishError(err))
    }
  }, [academyId, sessionId])

  useEffect(() => {
    let cancelled = false
    const id = ++requestId.current
    const isCurrent = () => !cancelled && id === requestId.current
    Promise.all([getSession(academyId, sessionId), listDrills(academyId)])
      .then(([row, library]) => {
        if (!isCurrent()) return
        setSession(row)
        setDrills(library)
      })
      .catch((err: unknown) => {
        if (isCurrent()) setLoadError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, sessionId])

  if (loadError) return <LoadError message={loadError} onRetry={() => void load()} />
  if (optionsError) return <LoadError message={optionsError} onRetry={retryOptions} />
  if (session === undefined || !drills || !options) return <p className="text-muted-foreground">Cargando sesión…</p>
  if (session === null) return <p className="rounded-lg border-2 p-4">No encontramos esta sesión.</p>

  const current = session
  const groupName = options.groups.find((g) => g.id === current.groupId)?.name ?? 'Grupo'
  const details = [
    `${current.startTime}–${current.endTime}`,
    findCourtName(options.courts, current.courtId),
    findCoachName(options.coaches, current.coachMembershipId),
  ].filter(Boolean)

  async function handleSave(values: NewSessionInput) {
    await updateSession(academyId, current.id, values)
    setSession((prev) => (prev ? { ...prev, ...values, groupId: prev.groupId } : prev))
    setEditing(false)
  }

  async function handleDelete() {
    setActionError(null)
    setBusy(true)
    try {
      await deleteSession(academyId, current.id)
      navigate(back.to, { replace: true })
    } catch (err) {
      setActionError(toSpanishError(err))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={groupName} description={formatSessionDate(current.date)} />
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-4">
          {editing ? (
            <SessionForm
              options={options}
              initial={current}
              submitLabel="Guardar cambios"
              onSubmit={handleSave}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <>
              <p className="text-lg">{details.join(' · ')}</p>
              <Button className="min-h-12 text-lg" onClick={() => navigate(`/clase/${current.id}`)} disabled={busy}>
                Pasar asistencia
              </Button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" className="sm:flex-1" onClick={() => setEditing(true)} disabled={busy}>
                  Editar fecha, hora o cancha
                </Button>
                <ConfirmButton
                  label="Eliminar sesión"
                  confirmLabel="Sí, eliminar"
                  disabled={busy}
                  onConfirm={() => void handleDelete()}
                />
              </div>
              {actionError && (
                <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                  {actionError}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <PlanBuilder session={current} drills={drills} onSaved={(blocks) => setSession((prev) => (prev ? { ...prev, blocks } : prev))} />
    </>
  )
}
