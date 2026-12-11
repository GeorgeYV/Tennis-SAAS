import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import type { Court, CourtInput } from '@/services/courts'

import { CourtForm } from './CourtForm'
import { SURFACE_LABELS } from './surfaceLabels'

type CourtListItemProps = {
  court: Court
  onUpdate: (courtId: string, values: CourtInput) => Promise<void>
  onToggleActive: (courtId: string, isActive: boolean) => Promise<void>
  // Blocks new actions while the list may be outdated (open forms still work).
  locked?: boolean
}

export function CourtListItem({ court, onUpdate, onToggleActive, locked = false }: CourtListItemProps) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (editing) {
    return (
      <li className="rounded-lg border-2 p-4">
        <CourtForm
          idPrefix={`court-${court.id}`}
          initial={{ name: court.name, surface: court.surface }}
          submitLabel="Guardar"
          onSubmit={async (values) => {
            await onUpdate(court.id, values)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  async function handleToggle() {
    setError(null)
    setBusy(true)
    try {
      await onToggleActive(court.id, !court.isActive)
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={`flex flex-col gap-3 rounded-lg border-2 p-4 ${court.isActive ? '' : 'opacity-60'}`}>
      <div>
        <p className="text-lg font-bold">{court.name}</p>
        <p className="text-muted-foreground">
          {SURFACE_LABELS[court.surface]}
          {!court.isActive && ' · Desactivada'}
        </p>
      </div>
      {error && (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => setEditing(true)} disabled={busy || locked}>
          Editar
        </Button>
        <Button variant="outline" className="flex-1" onClick={handleToggle} disabled={busy || locked}>
          {court.isActive ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    </li>
  )
}
