import type { Coach } from '@/services/coaches'

import { ConfirmButton } from '@/components/common/ConfirmButton'

type CoachItemProps = {
  coach: Coach
  busy: boolean
  onRemove: (membershipId: string) => void
}

export function CoachItem({ coach, busy, onRemove }: CoachItemProps) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border-2 p-4">
      <p className="text-lg font-bold">{coach.displayName ?? 'Entrenador sin nombre'}</p>
      <ConfirmButton
        label="Quitar de la academia"
        confirmLabel="Sí, quitar"
        disabled={busy}
        onConfirm={() => onRemove(coach.membershipId)}
      />
    </li>
  )
}
