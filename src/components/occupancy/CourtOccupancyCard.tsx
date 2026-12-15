import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DEFAULT_BRAND_COLOR } from '@/lib/brandColor'
import { toSpanishError } from '@/lib/errorMessage'
import { getOpeningHours, type OpeningHours } from '@/services/academies'
import { listCourts } from '@/services/courts'
import { listGroups } from '@/services/groups'

import { computeOccupancy, type Occupancy } from './computeOccupancy'
import { OccupancyGrid } from './OccupancyGrid'

// Owner dashboard card: weekly court occupancy from the groups' schedules.
export function CourtOccupancyCard({ academyId }: { academyId: string }) {
  const [data, setData] = useState<{ hours: OpeningHours; occupancy: Occupancy } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getOpeningHours(academyId), listCourts(academyId), listGroups(academyId)])
      .then(([hours, courts, groups]) => {
        if (cancelled) return
        setData({ hours, occupancy: computeOccupancy(courts, groups, hours) })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, attempt])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ocupación de canchas</CardTitle>
        <CardDescription>
          Según los horarios fijos de los grupos
          {data && `, de ${data.hours.opensAt} a ${data.hours.closesAt} todos los días`}.{' '}
          <Link to="/ajustes" className="font-semibold text-primary underline">
            Cambiar horario
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <>
            <p role="alert" className="font-semibold text-destructive">
              {error}
            </p>
            <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
              Reintentar
            </Button>
          </>
        )}
        {!error && !data && <p className="text-muted-foreground">Cargando…</p>}
        {data && <OccupancyDetails occupancy={data.occupancy} />}
      </CardContent>
    </Card>
  )
}

function OccupancyDetails({ occupancy }: { occupancy: Occupancy }) {
  const brandColor = useSession().membership?.academy.primaryColor ?? DEFAULT_BRAND_COLOR
  if (occupancy.courts.length === 0) {
    return <p className="text-muted-foreground">No hay canchas activas. Agrégalas en Ajustes.</p>
  }
  return (
    <>
      <p className="text-4xl font-bold">
        {occupancy.overallPercent}&nbsp;%<span className="ml-2 text-base font-normal text-muted-foreground">en total</span>
      </p>
      <ul className="flex flex-col gap-2">
        {occupancy.courts.map((court) => (
          <li key={court.courtId} className="flex flex-col gap-1">
            <div className="flex justify-between gap-3 font-semibold">
              <span className="truncate">{court.name}</span>
              <span>{court.percent}&nbsp;%</span>
            </div>
            <div className="h-3 rounded-full bg-muted" aria-hidden>
              <div className="h-3 rounded-full bg-primary" style={{ width: `${Math.min(court.percent, 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {occupancy.groupsWithoutCourt > 0 && (
        <p className="text-sm text-muted-foreground">
          {occupancy.groupsWithoutCourt === 1
            ? '1 grupo con horario no tiene cancha activa asignada y no se cuenta.'
            : `${occupancy.groupsWithoutCourt} grupos con horario no tienen cancha activa asignada y no se cuentan.`}
        </p>
      )}
      <div>
        <h3 className="mb-2 font-semibold">Por día y hora</h3>
        <OccupancyGrid hours={occupancy.hours} grid={occupancy.grid} totalCourts={occupancy.courts.length} brandColor={brandColor} />
        <p className="mt-2 text-sm text-muted-foreground">
          El número indica cuántas canchas tienen clase en esa hora. Más oscuro = más ocupado. Toca o pasa el cursor por una casilla para ver el %.
        </p>
      </div>
    </>
  )
}
