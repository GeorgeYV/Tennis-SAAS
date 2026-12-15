import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { MyStudentDetail } from '@/components/family/MyStudentDetail'
import { Button } from '@/components/ui/button'

// Family portal: one linked student. Data access is limited by the database.
export function MyStudentPage() {
  const { studentId = '' } = useParams()
  const { membership } = useSession()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/">
          <ArrowLeft aria-hidden /> Inicio
        </Link>
      </Button>
      {membership?.role === 'player' ? (
        // key: a different student starts from a clean state.
        <MyStudentDetail key={studentId} studentId={studentId} />
      ) : (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Esta sección es para las familias de los alumnos.</p>
      )}
    </>
  )
}
