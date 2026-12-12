import { DrillsList } from '@/components/drills/DrillsList'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { TrainingsTabs } from '@/components/trainings/TrainingsTabs'

export function DrillsPage() {
  return (
    <>
      <PageHeader title="Entrenamientos" description="Biblioteca de ejercicios de la academia." />
      <StaffOnly>
        <TrainingsTabs />
        <DrillsList />
      </StaffOnly>
    </>
  )
}
