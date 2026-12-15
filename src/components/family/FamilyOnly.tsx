import type { ReactNode } from 'react'

import { useSession } from '@/app/useSession'

// Shows its content only to family accounts. Data access is still limited by
// the database; this only avoids showing staff an empty family screen.
export function FamilyOnly({ children }: { children: ReactNode }) {
  const { membership } = useSession()
  if (membership?.role === 'player') return <>{children}</>
  return <p className="rounded-lg border-2 p-4 text-muted-foreground">Esta sección es para las familias de los alumnos.</p>
}
