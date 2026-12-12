import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { createStudent, type StudentInput } from '@/services/students'

import { StudentForm } from './StudentForm'

export function NewStudentForm() {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per form: a retry after a lost answer finds the stored student.
  const [studentId] = useState(() => crypto.randomUUID())

  async function handleCreate(values: StudentInput) {
    if (!membership) return
    const student = await createStudent(membership.academy.id, studentId, values)
    navigate(`/alumnos/${student.id}`, { replace: true })
  }

  return <StudentForm submitLabel="Guardar alumno" onSubmit={handleCreate} onCancel={() => navigate('/alumnos')} />
}
