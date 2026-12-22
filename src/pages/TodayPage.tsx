import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { FamilyHome } from '@/components/family/FamilyHome'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { AttendanceAlerts } from '@/components/today/AttendanceAlerts'
import { GettingStarted } from '@/components/today/GettingStarted'
import { TodayClasses } from '@/components/today/TodayClasses'
import { Button } from '@/components/ui/button'

export function TodayPage() {
  const { membership } = useSession()
  if (membership?.role === 'player') return <FamilyHome />
  return (
    <>
      <PageHeader
        title="Hoy en cancha"
        description="Tus clases del día."
        action={
          <Button asChild variant="outline">
            <Link to="/entrenamientos">
              <CalendarDays aria-hidden /> Calendario
            </Link>
          </Button>
        }
      />
      <StaffOnly>
        {membership?.role === 'owner' && <GettingStarted academyId={membership.academy.id} />}
        {membership?.role === 'owner' && <AttendanceAlerts academyId={membership.academy.id} />}
        <TodayClasses />
      </StaffOnly>
    </>
  )
}
