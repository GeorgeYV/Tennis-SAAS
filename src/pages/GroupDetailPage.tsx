import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { GroupDetail } from '@/components/groups/GroupDetail'
import { StaffOnly } from '@/components/students/StaffOnly'
import { Button } from '@/components/ui/button'

export function GroupDetailPage() {
  const { groupId = '' } = useParams()
  return (
    <>
      <Button asChild variant="ghost" className="mb-2 -ml-3">
        <Link to="/alumnos/grupos">
          <ArrowLeft aria-hidden /> Grupos
        </Link>
      </Button>
      <StaffOnly>
        {/* key: a different group starts from a clean state. */}
        <GroupDetail key={groupId} groupId={groupId} />
      </StaffOnly>
    </>
  )
}
