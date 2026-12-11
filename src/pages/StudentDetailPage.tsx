import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { StaffOnly } from '@/components/students/StaffOnly'
import { StudentDetail } from '@/components/students/StudentDetail'
import { Button } from '@/components/ui/button'

export function StudentDetailPage() {
  const { studentId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/alumnos">
          <ArrowLeft aria-hidden /> Alumnos
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different student starts from a clean state. */}
        <StudentDetail key={studentId} studentId={studentId} />
      </StaffOnly>
    </>
  )
}
