import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { VideoCompare } from '@/components/videos/VideoCompare'

// Family portal: before/after comparison of one linked student's videos.
export function MyStudentComparePage() {
  const { studentId = '' } = useParams()
  const { membership } = useSession()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={`/mi-alumno/${studentId}`}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <PageHeader title="Antes y después" />
      {membership?.role === 'player' ? (
        <VideoCompare key={studentId} studentId={studentId} />
      ) : (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Esta sección es para las familias de los alumnos.</p>
      )}
    </>
  )
}
