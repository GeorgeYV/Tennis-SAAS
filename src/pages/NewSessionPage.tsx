import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { NewSessionForm } from '@/components/sessions/NewSessionForm'
import { useReturnPath } from '@/components/sessions/useReturnPath'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewSessionPage() {
  const back = useReturnPath()
  return (
    <>
      <BackLink to={back.to} label={back.label} />
      <PageHeader title="Nueva sesión" description="Elige el grupo y el horario. Después armas el plan." />
      <StaffOnly>
        <NewSessionForm />
      </StaffOnly>
    </>
  )
}
