import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { studentSectionPath } from '@/components/students/studentSections'
import { Button } from '@/components/ui/button'
import { VideoCompare } from '@/components/videos/VideoCompare'

export function VideoComparePage() {
  const { studentId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={studentSectionPath(studentId, 'videos')}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <PageHeader title="Antes y después" />
      <StaffOnly>
        <VideoCompare key={studentId} studentId={studentId} />
      </StaffOnly>
    </>
  )
}
