import { useEffect, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { listCourts, type Court } from '@/services/courts'
import { listGroupCoaches, type GroupCoach } from '@/services/groups'

export type GroupOptions = { coaches: GroupCoach[]; courts: Court[] }

// Coaches and courts that a group can use, with a retry on failure.
export function useGroupOptions(academyId: string | undefined) {
  const [options, setOptions] = useState<GroupOptions | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    Promise.all([listGroupCoaches(academyId), listCourts(academyId)])
      .then(([coaches, courts]) => {
        if (cancelled) return
        setOptions({ coaches, courts })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, attempt])

  const retry = () => {
    setError(null)
    setAttempt((n) => n + 1)
  }
  return { options, error, retry }
}
