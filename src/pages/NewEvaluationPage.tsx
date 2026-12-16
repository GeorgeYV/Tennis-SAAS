import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { NewEvaluationForm } from '@/components/evaluations/NewEvaluationForm'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { studentSectionPath } from '@/components/students/studentSections'
import { Button } from '@/components/ui/button'

export function NewEvaluationPage() {
  const { studentId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={studentSectionPath(studentId, 'progreso')}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <PageHeader title="Nueva evaluación" />
      <StaffOnly>
        <NewEvaluationForm studentId={studentId} />
      </StaffOnly>
    </>
  )
}
