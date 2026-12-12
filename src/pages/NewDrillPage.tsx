import { NewDrillForm } from '@/components/drills/NewDrillForm'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewDrillPage() {
  return (
    <>
      <PageHeader title="Nuevo ejercicio" />
      <StaffOnly>
        <NewDrillForm />
      </StaffOnly>
    </>
  )
}
