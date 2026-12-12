import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { createGroup, type GroupInput } from '@/services/groups'

import { GroupForm } from './GroupForm'
import { useGroupOptions } from './useGroupOptions'

export function NewGroupForm() {
  const { membership } = useSession()
  const navigate = useNavigate()
  const academyId = membership?.academy.id
  const { options, error, retry } = useGroupOptions(academyId)
  // One id per form: a retry after a lost answer finds the stored group.
  const [groupId] = useState(() => crypto.randomUUID())

  async function handleCreate(values: GroupInput) {
    if (!academyId) return
    await createGroup(academyId, groupId, values)
    navigate(`/alumnos/grupos/${groupId}`, { replace: true })
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
        <p className="font-semibold text-destructive">{error}</p>
        <Button variant="outline" onClick={retry}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (!options) return <p className="text-muted-foreground">Cargando…</p>
  return (
    <GroupForm
      options={options}
      submitLabel="Crear grupo"
      onSubmit={handleCreate}
      onCancel={() => navigate('/alumnos/grupos')}
    />
  )
}
