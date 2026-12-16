import { useEffect, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { getSubscription, type Subscription } from '@/services/subscription'

// Loads the academy's subscription. `subscription` is undefined while loading.
export function useSubscription(academyId: string, enabled = true) {
  const [subscription, setSubscription] = useState<Subscription | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    getSubscription(academyId)
      .then((result) => {
        if (!cancelled) setSubscription(result)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, enabled])

  return { subscription, error }
}
