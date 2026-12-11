import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { StudentForm } from '@/components/students/StudentForm'
import { createStudent, type StudentInput } from '@/services/students'

export function NewStudentPage() {
  const { membership } = useSession()
  const navigate = useNavigate()

  async function handleCreate(values: StudentInput) {
    if (!membership) return
    const student = await createStudent(membership.academy.id, values)
    navigate(`/alumnos/${student.id}`, { replace: true })
  }

  return (
    <>
      <PageHeader title="Nuevo alumno" />
      <StaffOnly>
        <StudentForm submitLabel="Guardar alumno" onSubmit={handleCreate} onCancel={() => navigate('/alumnos')} />
      </StaffOnly>
    </>
  )
}
