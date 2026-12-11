import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { createCourt, listCourts, setCourtActive, updateCourt, type Court, type CourtInput } from '@/services/courts'

import { CourtForm } from './CourtForm'
import { CourtListItem } from './CourtListItem'

type CourtsSectionProps = {
  academyId: string
}

// Owner-only section in Settings to manage the academy's courts.
// Render with key={academyId} so switching academy starts from a clean state.
export function CourtsSection({ academyId }: CourtsSectionProps) {
  const [courts, setCourts] = useState<Court[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // True when a refresh failed after a change: the list may be outdated.
  const [stale, setStale] = useState(false)

  // Each load gets a number; only the newest one may update the list, so a
  // slow, older response can never overwrite newer data.
  const latestLoad = useRef(0)

  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current
    try {
      const rows = await listCourts(academyId)
      if (loadId !== latestLoad.current) return
      setCourts(rows)
      setStale(false)
      setLoadError(null)
    } catch (err) {
      if (loadId !== latestLoad.current) return
      // The change was saved but the list could not be refreshed. Keep the
      // list (and any open edit forms) but lock its buttons until a retry.
      setStale(true)
      setLoadError(toSpanishError(err))
    }
  }, [academyId])

  // Initial load; later reloads happen after each change.
  useEffect(() => {
    const loadId = ++latestLoad.current
    listCourts(academyId)
      .then((rows) => {
        if (loadId === latestLoad.current) setCourts(rows)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [academyId])

  // Always refresh after a write, even if it failed: the server may have
  // saved it before the connection dropped, so the list must be reconciled.
  async function writeThenReload(write: () => Promise<unknown>) {
    try {
      await write()
    } finally {
      await reload()
    }
  }

  async function handleCreate(values: CourtInput) {
    await writeThenReload(() => createCourt(academyId, values))
  }

  async function handleUpdate(courtId: string, values: CourtInput) {
    await writeThenReload(() => updateCourt(academyId, courtId, values))
  }

  async function handleToggleActive(courtId: string, isActive: boolean) {
    await writeThenReload(() => setCourtActive(academyId, courtId, isActive))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Canchas</CardTitle>
        <CardDescription>Las canchas desactivadas no se ofrecen al planificar clases.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {loadError && (
          <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
            <p className="font-semibold text-destructive">No se pudo cargar la lista de canchas. {loadError}</p>
            <Button variant="outline" onClick={() => void reload()}>
              Reintentar
            </Button>
          </div>
        )}
        {courts === null && !loadError && <p className="text-muted-foreground">Cargando canchas…</p>}
        {courts?.length === 0 && <p className="text-muted-foreground">Todavía no hay canchas. Añade la primera.</p>}
        {courts && courts.length > 0 && (
          <ul className="flex flex-col gap-3">
            {courts.map((court) => (
              <CourtListItem
                key={court.id}
                court={court}
                onUpdate={handleUpdate}
                onToggleActive={handleToggleActive}
                locked={stale}
              />
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 border-t-2 pt-5">
          <h3 className="text-lg font-bold">Añadir cancha</h3>
          <CourtForm idPrefix="new-court" submitLabel="Añadir cancha" onSubmit={handleCreate} />
        </div>
      </CardContent>
    </Card>
  )
}
