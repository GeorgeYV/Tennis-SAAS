import { NewGroupForm } from '@/components/groups/NewGroupForm'
import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewGroupPage() {
  return (
    <>
      <BackLink to="/alumnos/grupos" label="Grupos" />
      <PageHeader title="Nuevo grupo" />
      <StaffOnly>
        <NewGroupForm />
      </StaffOnly>
    </>
  )
}
