import { useEffect, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { listCourts, type Court } from '@/services/courts'
import { listGroupCoaches, listGroups, type Group, type GroupCoach } from '@/services/groups'

export type SessionOptions = { groups: Group[]; coaches: GroupCoach[]; courts: Court[] }

// Groups (with their schedules), coaches and courts a session can use.
export function useSessionOptions(academyId: string | undefined) {
  const [options, setOptions] = useState<SessionOptions | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    Promise.all([listGroups(academyId), listGroupCoaches(academyId), listCourts(academyId)])
      .then(([groups, coaches, courts]) => {
        if (cancelled) return
        setOptions({ groups, coaches, courts })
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
