import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { FamilyOnly } from '@/components/family/FamilyOnly'
import { MatchDetail } from '@/components/matches/MatchDetail'
import { Button } from '@/components/ui/button'

// Family portal: one match of a linked student.
export function MyStudentMatchPage() {
  const { studentId = '', matchId = '' } = useParams()
  const basePath = `/mi-alumno/${studentId}`
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={basePath}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <FamilyOnly>
        {/* key: a different match starts from a clean state. */}
        <MatchDetail key={matchId} studentId={studentId} matchId={matchId} basePath={basePath} />
      </FamilyOnly>
    </>
  )
}
