import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { NewStudentForm } from '@/components/students/NewStudentForm'
import { StaffOnly } from '@/components/students/StaffOnly'

export function NewStudentPage() {
  return (
    <>
      <BackLink to="/alumnos" label="Alumnos" />
      <PageHeader title="Nuevo alumno" />
      <StaffOnly>
        <NewStudentForm />
      </StaffOnly>
    </>
  )
}
