import { NewGroupForm } from '@/components/groups/NewGroupForm'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewGroupPage() {
  return (
    <>
      <PageHeader title="Nuevo grupo" />
      <StaffOnly>
        <NewGroupForm />
      </StaffOnly>
    </>
  )
}
