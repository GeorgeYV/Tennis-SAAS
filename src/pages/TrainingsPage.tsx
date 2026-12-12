import { ComingSoon } from '@/components/layout/ComingSoon'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { TrainingsTabs } from '@/components/trainings/TrainingsTabs'

export function TrainingsPage() {
  return (
    <>
      <PageHeader title="Entrenamientos" description="Planificación de sesiones y ejercicios." />
      <StaffOnly>
        <TrainingsTabs />
        <ComingSoon />
      </StaffOnly>
    </>
  )
}
