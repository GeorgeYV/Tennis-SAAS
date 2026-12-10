import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'

import { applyBrandColor } from '@/lib/brandColor'
import { getMyMembership, type Membership } from '@/services/academies'
import { getSession, onSessionChange } from '@/services/auth'
import { SessionContext } from './session-context'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [membership, setMembership] = useState<Membership | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  // User id whose membership is currently loaded (undefined = nothing loaded yet).
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined)

  const userId = session?.user.id ?? null

  const loadMembership = useCallback(async (id: string | null) => {
    setMembership(id ? await getMyMembership(id) : null)
  }, [])

  // Track the auth session.
  useEffect(() => {
    getSession()
      .then(setSession)
      .finally(() => setSessionReady(true))
    return onSessionChange(setSession)
  }, [])

  // Load the academy whenever the signed-in user changes.
  useEffect(() => {
    if (!sessionReady) return
    let cancelled = false
    const request = userId ? getMyMembership(userId) : Promise.resolve(null)
    request
      .catch((err) => {
        console.error('Could not load academy membership', err)
        return null
      })
      .then((result) => {
        if (cancelled) return
        setMembership(result)
        setLoadedFor(userId)
      })
    return () => {
      cancelled = true
    }
  }, [sessionReady, userId])

  useEffect(() => {
    applyBrandColor(membership?.academy.primaryColor ?? null)
  }, [membership])

  const loading = !sessionReady || loadedFor !== userId
  const refreshMembership = useCallback(() => loadMembership(userId), [loadMembership, userId])

  const value = useMemo(
    () => ({ loading, session, membership, refreshMembership }),
    [loading, session, membership, refreshMembership],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
