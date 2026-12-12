import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { SessionDetail } from '@/components/sessions/SessionDetail'
import { StaffOnly } from '@/components/students/StaffOnly'
import { Button } from '@/components/ui/button'

export function SessionDetailPage() {
  const { sessionId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/entrenamientos">
          <ArrowLeft aria-hidden /> Sesiones
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different session starts from a clean state. */}
        <SessionDetail key={sessionId} sessionId={sessionId} />
      </StaffOnly>
    </>
  )
}
