import { PageHeader } from '@/components/layout/PageHeader'
import { SessionsList } from '@/components/sessions/SessionsList'
import { StaffOnly } from '@/components/students/StaffOnly'
import { TrainingsTabs } from '@/components/trainings/TrainingsTabs'

export function TrainingsPage() {
  return (
    <>
      <PageHeader title="Entrenamientos" description="Planificación de sesiones y ejercicios." />
      <StaffOnly>
        <TrainingsTabs />
        <SessionsList />
      </StaffOnly>
    </>
  )
}
