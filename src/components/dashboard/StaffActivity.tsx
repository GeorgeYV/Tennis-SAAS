import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { StaffActivity as StaffActivityRow } from '@/services/dashboard'

function staffName(row: StaffActivityRow): string {
  if (row.name) return row.name
  return row.role === 'owner' ? 'Director' : 'Entrenador'
}

// Classes with attendance, evaluations and notes per staff member, last 30 days.
export function StaffActivity({ staff }: { staff: StaffActivityRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actividad del equipo</CardTitle>
        <CardDescription>Últimos 30 días. Clases = clases con asistencia tomada.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col">
          {staff.map((row) => (
            <li key={row.membershipId} className="flex flex-col gap-2 border-t-2 py-3 first:border-t-0 first:pt-0">
              <p className="text-lg font-semibold">
                {staffName(row)}
                {row.role === 'owner' && row.name && <span className="ml-2 text-sm font-normal text-muted-foreground">(Director)</span>}
              </p>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md bg-muted px-1 py-2">
                  <dt className="text-xs text-muted-foreground">Clases</dt>
                  <dd className="text-2xl font-bold">{row.classes}</dd>
                </div>
                <div className="rounded-md bg-muted px-1 py-2">
                  <dt className="text-xs text-muted-foreground">Evaluaciones</dt>
                  <dd className="text-2xl font-bold">{row.evaluations}</dd>
                </div>
                <div className="rounded-md bg-muted px-1 py-2">
                  <dt className="text-xs text-muted-foreground">Notas</dt>
                  <dd className="text-2xl font-bold">{row.notes}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
