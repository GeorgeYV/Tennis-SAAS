import { useCallback, useEffect, useRef, useState } from 'react'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { getDrill, setDrillActive, updateDrill, type Drill, type DrillInput } from '@/services/drills'

import { DrillForm } from './DrillForm'
import { FOCUS_LABELS, minutesLabel } from './drillFormat'

// undefined = loading, null = not found.
type Loaded = Drill | null | undefined

export function DrillDetail({ drillId }: { drillId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const isOwner = membership?.role === 'owner'
  const [drill, setDrill] = useState<Loaded>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadError, setReloadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  // Only the newest request may update the screen.
  const requestId = useRef(0)

  // Reloads after a change. If the drill is already on screen, a failure is
  // shown inline so the page stays.
  const load = useCallback(async () => {
    const id = ++requestId.current
    try {
      const row = await getDrill(academyId, drillId)
      if (id !== requestId.current) return
      setDrill(row)
      setLoadError(null)
      setReloadError(null)
    } catch (err) {
      if (id !== requestId.current) return
      if (drill) setReloadError(toSpanishError(err))
      else setLoadError(toSpanishError(err))
    }
  }, [academyId, drillId, drill])

  useEffect(() => {
    let cancelled = false
    const id = ++requestId.current
    const isCurrent = () => !cancelled && id === requestId.current
    getDrill(academyId, drillId)
      .then((row) => {
        if (isCurrent()) setDrill(row)
      })
      .catch((err: unknown) => {
        if (isCurrent()) setLoadError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, drillId])

  if (loadError) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
        <p className="font-semibold text-destructive">{loadError}</p>
        <Button variant="outline" onClick={() => void load()}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (drill === undefined) return <p className="text-muted-foreground">Cargando ejercicio…</p>
  if (drill === null) return <p className="rounded-lg border-2 p-4">No encontramos este ejercicio.</p>

  async function handleSave(values: DrillInput) {
    // Reload even if the save fails: the server may have stored it anyway.
    // On success, show the saved values at once so reopening the editor
    // never starts from the values before this save.
    try {
      await updateDrill(academyId, drillId, values)
      setDrill((current) => (current ? { ...current, ...values } : current))
      setEditing(false)
    } finally {
      await load()
    }
  }

  async function handleToggleActive(isActive: boolean) {
    setActionError(null)
    setBusy(true)
    try {
      await setDrillActive(academyId, drillId, isActive)
    } catch (err) {
      setActionError(toSpanishError(err))
    }
    await load()
    setBusy(false)
  }

  return (
    <>
      <PageHeader title={drill.name} description={drill.isActive ? undefined : 'Ejercicio archivado'} />
      {reloadError && (
        <div role="alert" className="mb-4 flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">No se pudieron recargar los datos. {reloadError}</p>
          <Button variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      )}
      <Card>
        <CardContent className="flex flex-col gap-5">
          {editing ? (
            <DrillForm initial={drill} submitLabel="Guardar cambios" onSubmit={handleSave} onCancel={() => setEditing(false)} />
          ) : (
            <>
              <dl className="flex flex-col gap-4">
                <div>
                  <dt className="text-sm font-semibold text-muted-foreground">Enfoque</dt>
                  <dd className="text-lg">{FOCUS_LABELS[drill.focus]}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-muted-foreground">Duración</dt>
                  <dd className="text-lg">{minutesLabel(drill.durationMinutes)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-muted-foreground">Objetivo y explicación</dt>
                  <dd className="whitespace-pre-line text-lg">{drill.description || '—'}</dd>
                </div>
              </dl>
              <Button size="lg" onClick={() => setEditing(true)} disabled={busy}>
                Editar ejercicio
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {isOwner && !editing && (
        <div className="mt-4 flex flex-col gap-3">
          {actionError && (
            <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
              {actionError}
            </p>
          )}
          {drill.isActive ? (
            <ConfirmButton
              label="Archivar ejercicio"
              confirmLabel="Sí, archivar"
              disabled={busy}
              onConfirm={() => void handleToggleActive(false)}
            />
          ) : (
            <Button variant="outline" disabled={busy} onClick={() => void handleToggleActive(true)}>
              Reactivar ejercicio
            </Button>
          )}
          <p className="text-sm text-muted-foreground">
            Un ejercicio archivado no se borra: deja de aparecer en la biblioteca y puedes reactivarlo.
          </p>
        </div>
      )}
    </>
  )
}
