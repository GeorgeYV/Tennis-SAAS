import { NewDrillForm } from '@/components/drills/NewDrillForm'
import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewDrillPage() {
  return (
    <>
      <BackLink to="/entrenamientos/ejercicios" label="Ejercicios" />
      <PageHeader title="Nuevo ejercicio" />
      <StaffOnly>
        <NewDrillForm />
      </StaffOnly>
    </>
  )
}
