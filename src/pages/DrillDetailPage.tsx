import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { DrillDetail } from '@/components/drills/DrillDetail'
import { StaffOnly } from '@/components/students/StaffOnly'
import { Button } from '@/components/ui/button'

export function DrillDetailPage() {
  const { drillId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/entrenamientos/ejercicios">
          <ArrowLeft aria-hidden /> Ejercicios
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different drill starts from a clean state. */}
        <DrillDetail key={drillId} drillId={drillId} />
      </StaffOnly>
    </>
  )
}
