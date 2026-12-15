import { useSession } from '@/app/useSession'
import { DirectorDashboard } from '@/components/dashboard/DirectorDashboard'
import { PageHeader } from '@/components/layout/PageHeader'

export function DashboardPage() {
  const { membership } = useSession()
  if (!membership) return null
  return (
    <>
      <PageHeader title="Panel del director" description="Cómo va tu academia en los últimos 30 días." />
      {membership.role === 'owner' ? (
        <DirectorDashboard academyId={membership.academy.id} />
      ) : (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Esta sección es solo para el director.</p>
      )}
    </>
  )
}
