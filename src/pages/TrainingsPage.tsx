import { ComingSoon } from '@/components/layout/ComingSoon'
import { PageHeader } from '@/components/layout/PageHeader'

export function TrainingsPage() {
  return (
    <>
      <PageHeader title="Entrenamientos" description="Planificación de sesiones y ejercicios." />
      <ComingSoon />
    </>
  )
}
