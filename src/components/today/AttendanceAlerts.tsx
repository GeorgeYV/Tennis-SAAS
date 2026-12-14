import { TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listOpenAlerts, resolveAlert, type AttendanceAlert } from '@/services/attendance'

// Owner only: students with 3 absences in a row, until marked as reviewed.
export function AttendanceAlerts({ academyId }: { academyId: string }) {
  const [alerts, setAlerts] = useState<AttendanceAlert[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listOpenAlerts(academyId)
      .then((rows) => {
        if (!cancelled) setAlerts(rows)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId])

  async function handleResolve(alertId: string) {
    setError(null)
    setBusyId(alertId)
    try {
      await resolveAlert(alertId)
      setAlerts((prev) => prev.filter((a) => a.id !== alertId))
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setBusyId(null)
    }
  }

  if (alerts.length === 0 && !error) return null
  return (
    <section aria-labelledby="alerts-title" className="mb-6 flex flex-col gap-3 rounded-lg border-2 border-destructive p-4">
      <h2 id="alerts-title" className="flex items-center gap-2 text-xl font-bold text-destructive">
        <TriangleAlert aria-hidden /> Alertas de asistencia
      </h2>
      {error && (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {alerts.map((alert) => (
          <li key={alert.id} className="flex flex-col gap-2 border-t-2 pt-3 first:border-t-0 first:pt-0">
            <p className="text-lg">
              <strong>{alert.studentName}</strong> faltó 3 clases seguidas en <strong>{alert.groupName}</strong>.
            </p>
            <Button variant="outline" disabled={busyId === alert.id} onClick={() => void handleResolve(alert.id)}>
              {busyId === alert.id ? 'Guardando…' : 'Marcar como revisada'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
