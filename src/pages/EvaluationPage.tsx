import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { EvaluationDetail } from '@/components/evaluations/EvaluationDetail'
import { StaffOnly } from '@/components/students/StaffOnly'
import { studentSectionPath } from '@/components/students/studentSections'
import { Button } from '@/components/ui/button'

export function EvaluationPage() {
  const { studentId = '', evaluationId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={studentSectionPath(studentId, 'progreso')}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different evaluation starts from a clean state. */}
        <EvaluationDetail key={evaluationId} studentId={studentId} evaluationId={evaluationId} />
      </StaffOnly>
    </>
  )
}
