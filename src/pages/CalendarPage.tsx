import { ClassCalendar } from '@/components/calendar/ClassCalendar'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { TrainingsTabs } from '@/components/trainings/TrainingsTabs'

export function CalendarPage() {
  return (
    <>
      <PageHeader title="Entrenamientos" description="Clases de la academia por semana y mes." />
      <StaffOnly>
        <TrainingsTabs />
        <ClassCalendar />
      </StaffOnly>
    </>
  )
}
