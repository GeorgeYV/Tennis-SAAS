import type { ReactNode } from 'react'

import { useSession } from '@/app/useSession'

// Students are visible to owners and coaches only (also enforced by RLS).
export function StaffOnly({ children }: { children: ReactNode }) {
  const { membership } = useSession()
  if (!membership) return null
  if (membership.role === 'player') {
    return (
      <p className="rounded-lg border-2 p-4 text-muted-foreground">
        Esta sección es solo para el director y los entrenadores.
      </p>
    )
  }
  return children
}
