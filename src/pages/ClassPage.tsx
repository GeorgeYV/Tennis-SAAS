import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { ClassView } from '@/components/class/ClassView'
import { StaffOnly } from '@/components/students/StaffOnly'
import { Button } from '@/components/ui/button'

export function ClassPage() {
  const { sessionId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/">
          <ArrowLeft aria-hidden /> Hoy
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different class starts from a clean state. */}
        <ClassView key={sessionId} sessionId={sessionId} />
      </StaffOnly>
    </>
  )
}
