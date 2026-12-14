import { useSession } from '@/app/useSession'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { AttendanceAlerts } from '@/components/today/AttendanceAlerts'
import { TodayClasses } from '@/components/today/TodayClasses'

export function TodayPage() {
  const { membership } = useSession()
  return (
    <>
      <PageHeader title="Hoy en cancha" description="Tus clases del día." />
      <StaffOnly>
        {membership?.role === 'owner' && <AttendanceAlerts academyId={membership.academy.id} />}
        <TodayClasses />
      </StaffOnly>
    </>
  )
}
