import { PageHeader } from '@/components/layout/PageHeader'
import { NewSessionForm } from '@/components/sessions/NewSessionForm'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewSessionPage() {
  return (
    <>
      <PageHeader title="Nueva sesión" description="Elige el grupo y el horario. Después armas el plan." />
      <StaffOnly>
        <NewSessionForm />
      </StaffOnly>
    </>
  )
}
