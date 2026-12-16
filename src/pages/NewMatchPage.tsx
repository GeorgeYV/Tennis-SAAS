import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { NewMatchForm } from '@/components/matches/NewMatchForm'
import { StaffOnly } from '@/components/students/StaffOnly'
import { studentSectionPath } from '@/components/students/studentSections'
import { Button } from '@/components/ui/button'

export function NewMatchPage() {
  const { studentId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={studentSectionPath(studentId, 'partidos')}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <PageHeader title="Registrar partido" />
      <StaffOnly>
        {/* key: another student starts a new form with its own match id. */}
        <NewMatchForm
          key={studentId}
          studentId={studentId}
          basePath={`/alumnos/${studentId}`}
          backPath={studentSectionPath(studentId, 'partidos')}
        />
      </StaffOnly>
    </>
  )
}
