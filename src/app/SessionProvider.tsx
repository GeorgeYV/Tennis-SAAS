import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'

import { applyBrandColor } from '@/lib/brandColor'
import { toSpanishError } from '@/lib/errorMessage'
import { getMyMembership, type Membership } from '@/services/academies'
import { getSession, onSessionChange } from '@/services/auth'
import { SessionContext } from './session-context'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [membership, setMembership] = useState<Membership | null>(null)
  const [membershipError, setMembershipError] = useState<string | null>(null)
  // Bumped by retryMembership to load the academy again after an error.
  const [attempt, setAttempt] = useState(0)
  const [sessionReady, setSessionReady] = useState(false)
  // User id whose membership is currently loaded (undefined = nothing loaded yet).
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined)

  const userId = session?.user.id ?? null
  // Latest signed-in user, read after async loads finish.
  const currentUserId = useRef(userId)
  useEffect(() => {
    currentUserId.current = userId
  }, [userId])

  // Ignores the result if the user signed out or changed while loading, so
  // one account's academy can never be shown in another account's session.
  const loadMembership = useCallback(async (id: string | null) => {
    const result = id ? await getMyMembership(id) : null
    if (currentUserId.current === id) setMembership(result)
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
      .then((result) => {
        if (cancelled) return
        setMembership(result)
        setMembershipError(null)
        setLoadedFor(userId)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        console.error('Could not load academy membership', err)
        setMembership(null)
        setMembershipError(toSpanishError(err))
        setLoadedFor(userId)
      })
    return () => {
      cancelled = true
    }
  }, [sessionReady, userId, attempt])

  useEffect(() => {
    applyBrandColor(membership?.academy.primaryColor ?? null)
  }, [membership])

  const loading = !sessionReady || loadedFor !== userId
  const refreshMembership = useCallback(() => loadMembership(userId), [loadMembership, userId])
  const retryMembership = useCallback(() => {
    setLoadedFor(undefined)
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({ loading, session, membership, membershipError, retryMembership, refreshMembership }),
    [loading, session, membership, membershipError, retryMembership, refreshMembership],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
