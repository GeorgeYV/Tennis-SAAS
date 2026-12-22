import { useParams } from 'react-router'

import { BackLink } from '@/components/layout/BackLink'
import { SessionDetail } from '@/components/sessions/SessionDetail'
import { useReturnPath } from '@/components/sessions/useReturnPath'
import { StaffOnly } from '@/components/students/StaffOnly'

export function SessionDetailPage() {
  const { sessionId = '' } = useParams()
  const back = useReturnPath()
  return (
    <>
      <BackLink to={back.to} label={back.label} />
      <StaffOnly>
        {/* key: a different session starts from a clean state. */}
        <SessionDetail key={sessionId} sessionId={sessionId} />
      </StaffOnly>
    </>
  )
}
