import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { MatchDetail } from '@/components/matches/MatchDetail'
import { StaffOnly } from '@/components/students/StaffOnly'
import { Button } from '@/components/ui/button'

export function MatchPage() {
  const { studentId = '', matchId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to={`/alumnos/${studentId}`}>
          <ArrowLeft aria-hidden /> Alumno
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different match starts from a clean state. */}
        <MatchDetail key={matchId} studentId={studentId} matchId={matchId} basePath={`/alumnos/${studentId}`} />
      </StaffOnly>
    </>
  )
}
