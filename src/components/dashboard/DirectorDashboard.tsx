import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { CourtOccupancyCard } from '@/components/occupancy/CourtOccupancyCard'
import { todayIsoDate } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { getDirectorDashboard, type DirectorDashboard as Dashboard } from '@/services/dashboard'

import { formatPercent } from './dashboardFormat'
import { PendingEvaluations } from './PendingEvaluations'
import { StaffActivity } from './StaffActivity'
import { StatTile } from './StatTile'

export function DirectorDashboard({ academyId }: { academyId: string }) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    getDirectorDashboard(academyId, todayIsoDate())
      .then((data) => {
        if (cancelled) return
        setDashboard(data)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, attempt])

  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (!dashboard) return <p className="text-lg text-muted-foreground">Cargando…</p>

  const { newStudents, leftStudents, attendanceRate } = dashboard
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Resumen de los últimos 30 días" className="grid grid-cols-2 gap-3">
        <StatTile label="Alumnos activos" value={String(dashboard.activeStudents)} />
        <StatTile
          label="Asistencia"
          value={formatPercent(attendanceRate.current)}
          comparison={`30 días antes: ${formatPercent(attendanceRate.previous)}`}
        />
        <StatTile label="Altas" value={String(newStudents.current)} comparison={`30 días antes: ${newStudents.previous}`} />
        <StatTile label="Bajas" value={String(leftStudents.current)} comparison={`30 días antes: ${leftStudents.previous}`} />
      </section>
      {dashboard.openAlerts > 0 && (
        <Link to="/" className="rounded-lg border-2 border-destructive p-4 text-lg font-semibold text-destructive">
          {dashboard.openAlerts === 1
            ? '1 alumno con 3 faltas seguidas. Revísalo en Hoy.'
            : `${dashboard.openAlerts} alumnos con 3 faltas seguidas. Revísalos en Hoy.`}
        </Link>
      )}
      <PendingEvaluations
        total={dashboard.pendingEvaluations.total}
        students={dashboard.pendingEvaluations.students}
      />
      <CourtOccupancyCard academyId={academyId} />
      <StaffActivity staff={dashboard.staff} />
    </div>
  )
}
