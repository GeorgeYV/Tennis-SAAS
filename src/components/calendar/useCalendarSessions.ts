import { useEffect, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { listSessionsBetween, type TrainingSession } from '@/services/sessions'

// Sessions between two dates. Each result is kept with its range, so one
// week's sessions (or error) are never shown under another week.
export function useCalendarSessions(academyId: string | undefined, from: string, to: string) {
  const key = `${academyId}|${from}|${to}`
  const [loaded, setLoaded] = useState<{ key: string; rows: TrainingSession[] } | null>(null)
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listSessionsBetween(academyId, from, to)
      .then((rows) => {
        if (cancelled) return
        setLoaded({ key, rows })
        setFailed(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setFailed({ key, message: toSpanishError(err) })
      })
    return () => {
      cancelled = true
    }
  }, [academyId, from, to, key, attempt])

  return {
    sessions: loaded?.key === key ? loaded.rows : null,
    error: failed?.key === key ? failed.message : null,
    retry: () => {
      setFailed(null)
      setAttempt((n) => n + 1)
    },
  }
}
