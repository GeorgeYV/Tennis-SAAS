import { GroupsList } from '@/components/groups/GroupsList'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffOnly } from '@/components/students/StaffOnly'
import { StudentsTabs } from '@/components/students/StudentsTabs'

export function GroupsPage() {
  return (
    <>
      <PageHeader title="Alumnos" description="Grupos de entrenamiento y su horario semanal." />
      <StaffOnly>
        <StudentsTabs />
        <GroupsList />
      </StaffOnly>
    </>
  )
}
