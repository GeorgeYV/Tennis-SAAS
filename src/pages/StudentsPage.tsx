import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { StudentsList } from '@/components/students/StudentsList'
import { StudentsTabs } from '@/components/students/StudentsTabs'

export function StudentsPage() {
  return (
    <>
      <PageHeader title="Alumnos" description="Lista de alumnos de la academia." />
      <StaffOnly>
        <StudentsTabs />
        <StudentsList />
      </StaffOnly>
    </>
  )
}
