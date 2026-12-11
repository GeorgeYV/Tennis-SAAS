import { useCallback, useEffect, useState } from 'react'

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

  const reload = useCallback(async () => {
    try {
      setCourts(await listCourts(academyId))
      setLoadError(null)
    } catch (err) {
      setLoadError(toSpanishError(err))
    }
  }, [academyId])

  // Initial load; later reloads happen after each change.
  useEffect(() => {
    let cancelled = false
    listCourts(academyId)
      .then((rows) => {
        if (!cancelled) setCourts(rows)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId])

  async function handleCreate(values: CourtInput) {
    await createCourt(academyId, values)
    await reload()
  }

  async function handleUpdate(courtId: string, values: CourtInput) {
    await updateCourt(academyId, courtId, values)
    await reload()
  }

  async function handleToggleActive(courtId: string, isActive: boolean) {
    await setCourtActive(academyId, courtId, isActive)
    await reload()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Canchas</CardTitle>
        <CardDescription>Las canchas desactivadas no se ofrecen al planificar clases.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {loadError && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {loadError}
          </p>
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
