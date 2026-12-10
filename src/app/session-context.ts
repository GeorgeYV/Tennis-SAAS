import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'

import type { Membership } from '@/services/academies'

export type SessionState = {
  loading: boolean
  session: Session | null
  membership: Membership | null
  // Reloads the user's academy (e.g. after creating it or editing branding).
  refreshMembership: () => Promise<void>
}

export const SessionContext = createContext<SessionState | null>(null)
