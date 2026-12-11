import { useContext } from 'react'

import { SessionContext, type SessionState } from './session-context'

export function useSession(): SessionState {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside <SessionProvider>')
  return value
}
