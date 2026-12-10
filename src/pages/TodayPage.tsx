import { ComingSoon } from '@/components/layout/ComingSoon'
import { PageHeader } from '@/components/layout/PageHeader'

export function TodayPage() {
  return (
    <>
      <PageHeader title="Hoy en cancha" description="Tus clases del día." />
      <ComingSoon />
    </>
  )
}
