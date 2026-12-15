import { useEffect, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { getOpeningHours, updateOpeningHours } from '@/services/academies'

function isHalfHour(time: string): boolean {
  return /^\d{2}:(00|30)$/.test(time)
}

// Owner-only card in Settings. The hours are used for court occupancy.
// Render with key={academyId} so switching academy starts from a clean state.
export function OpeningHoursForm({ academyId }: { academyId: string }) {
  const [opensAt, setOpensAt] = useState<string | null>(null)
  const [closesAt, setClosesAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getOpeningHours(academyId)
      .then((hours) => {
        if (cancelled) return
        setOpensAt(hours.opensAt)
        setClosesAt(hours.closesAt)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (opensAt === null || closesAt === null) return
    setError(null)
    setSaved(false)
    if (!isHalfHour(opensAt) || !isHalfHour(closesAt)) {
      setError('Usa horas exactas o medias horas (por ejemplo 07:00 o 07:30).')
      return
    }
    if (closesAt <= opensAt) {
      setError('La hora de cierre debe ser posterior a la de apertura.')
      return
    }
    setSaving(true)
    try {
      await updateOpeningHours(academyId, { opensAt, closesAt })
      setSaved(true)
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Horario de la academia</CardTitle>
        <CardDescription>El mismo para todos los días. Se usa para calcular la ocupación de canchas.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="opens-at">Abre</Label>
              <Input
                id="opens-at"
                type="time"
                step={1800}
                required
                disabled={opensAt === null || saving}
                value={opensAt ?? ''}
                onChange={(e) => {
                  setOpensAt(e.target.value)
                  setSaved(false)
                  setError(null)
                }}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="closes-at">Cierra</Label>
              <Input
                id="closes-at"
                type="time"
                step={1800}
                required
                disabled={closesAt === null || saving}
                value={closesAt ?? ''}
                onChange={(e) => {
                  setClosesAt(e.target.value)
                  setSaved(false)
                  setError(null)
                }}
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="font-semibold text-destructive">
              {error}
            </p>
          )}
          {saved && (
            <p role="status" className="font-semibold text-primary">
              Horario guardado.
            </p>
          )}
          <Button type="submit" disabled={saving || opensAt === null}>
            {saving ? 'Guardando…' : 'Guardar horario'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
