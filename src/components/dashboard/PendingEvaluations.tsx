import { Link } from 'react-router'

import { studentSectionPath } from '@/components/students/studentSections'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { PendingEvaluation } from '@/services/dashboard'

import { formatDate } from './dashboardFormat'

type PendingEvaluationsProps = {
  total: number
  students: PendingEvaluation[]
}

// Active students without a published evaluation in the last 60 days.
export function PendingEvaluations({ total, students }: PendingEvaluationsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sin evaluación reciente</CardTitle>
        <CardDescription>
          {total === 0
            ? 'Todos los alumnos activos tienen una evaluación publicada en los últimos 60 días.'
            : `${total} ${total === 1 ? 'alumno activo no tiene' : 'alumnos activos no tienen'} una evaluación publicada en los últimos 60 días.`}
        </CardDescription>
      </CardHeader>
      {students.length > 0 && (
        <CardContent>
          <ul className="flex flex-col">
            {students.map((student) => (
              <li key={student.id} className="border-t-2 first:border-t-0">
                <Link
                  to={studentSectionPath(student.id, 'progreso')}
                  className="flex min-h-12 items-center justify-between gap-3 py-2 text-lg font-semibold"
                >
                  <span className="truncate">{student.name}</span>
                  <span className="shrink-0 text-sm font-normal text-muted-foreground">
                    {student.lastEvaluatedOn ? `Última: ${formatDate(student.lastEvaluatedOn)}` : 'Nunca evaluado'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {total > students.length && (
            <p className="mt-2 text-sm text-muted-foreground">Se muestran los {students.length} que llevan más tiempo.</p>
          )}
        </CardContent>
      )}
    </Card>
  )
}
