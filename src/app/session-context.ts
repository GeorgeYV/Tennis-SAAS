import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'

import type { Membership } from '@/services/academies'

export type SessionState = {
  loading: boolean
  session: Session | null
  membership: Membership | null
  // Set when the academy could not be loaded (no connection, server down).
  // The app then shows an error instead of treating the user as academy-less.
  membershipError: string | null
  retryMembership: () => void
  // Reloads the user's academy (e.g. after creating it or editing branding).
  refreshMembership: () => Promise<void>
}

export const SessionContext = createContext<SessionState | null>(null)
