import type { ReactNode } from 'react'
import { Navigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { FullScreenLoader } from './FullScreenLoader'

type RequireAuthProps = {
  children: ReactNode
  // "member": must belong to an academy. "no-academy": signed in but without one.
  require?: 'member' | 'no-academy'
}

// Navigation guard only. Real data protection is enforced by RLS in Supabase.
export function RequireAuth({ children, require = 'member' }: RequireAuthProps) {
  const { loading, session, membership } = useSession()

  if (loading) return <FullScreenLoader />
  if (!session) return <Navigate to="/login" replace />
  if (require === 'member' && !membership) return <Navigate to="/crear-academia" replace />
  if (require === 'no-academy' && membership) return <Navigate to="/" replace />
  return children
}
