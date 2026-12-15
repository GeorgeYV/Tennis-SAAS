import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { FamilyOnly } from '@/components/family/FamilyOnly'
import { PageHeader } from '@/components/layout/PageHeader'
import { NewMatchForm } from '@/components/matches/NewMatchForm'
import { Button } from '@/components/ui/button'

// Family portal: record a match of one linked student.
export function MyStudentNewMatchPage() {
  const { studentId = '' } = useParams()
  const basePath = `/mi-alumno/${studentId}`
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={basePath}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <PageHeader title="Registrar partido" />
      <FamilyOnly>
        {/* key: another student starts a new form with its own match id. */}
        <NewMatchForm key={studentId} studentId={studentId} basePath={basePath} />
      </FamilyOnly>
    </>
  )
}
