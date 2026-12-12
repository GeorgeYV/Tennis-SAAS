import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { createDrill, type DrillInput } from '@/services/drills'

import { DrillForm } from './DrillForm'

export function NewDrillForm() {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per form: a retry after a lost answer finds the stored drill.
  const [drillId] = useState(() => crypto.randomUUID())

  async function handleCreate(values: DrillInput) {
    if (!membership) return
    const drill = await createDrill(membership.academy.id, drillId, values)
    navigate(`/entrenamientos/ejercicios/${drill.id}`, { replace: true })
  }

  return (
    <DrillForm
      submitLabel="Guardar ejercicio"
      onSubmit={handleCreate}
      onCancel={() => navigate('/entrenamientos/ejercicios')}
    />
  )
}
