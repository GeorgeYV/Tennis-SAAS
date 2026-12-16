import { useEffect, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { getSubscription, type Subscription } from '@/services/subscription'

// Reload this often while the app stays open, so a renewal or a deadline
// that passes shows up without reloading the page.
const REFRESH_MS = 10 * 60 * 1000

// Loads the academy's subscription. `subscription` is undefined while loading.
// It reloads when the app comes back to the foreground and every 10 minutes.
export function useSubscription(academyId: string, enabled = true) {
  const [subscription, setSubscription] = useState<Subscription | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    function load() {
      getSubscription(academyId)
        .then((result) => {
          if (cancelled) return
          setSubscription(result)
          setError(null)
        })
        .catch((err: unknown) => {
          if (!cancelled) setError(toSpanishError(err))
        })
    }

    function handleVisibility() {
      if (document.visibilityState === 'visible') load()
    }

    load()
    const timer = window.setInterval(load, REFRESH_MS)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [academyId, enabled])

  return { subscription, error }
}
