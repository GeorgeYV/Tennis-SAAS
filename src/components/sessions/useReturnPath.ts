import { useLocation } from 'react-router'

export type ReturnPath = { to: string; label: string; state: { from: string } | undefined }

// Where "back" goes from a session: the calendar, at the same date and
// filters, if the user came from there; otherwise the session list.
export function useReturnPath(): ReturnPath {
  const from = (useLocation().state as { from?: unknown } | null)?.from
  if (typeof from === 'string' && /^\/entrenamientos(\?|$)/.test(from)) {
    return { to: from, label: 'Calendario', state: { from } }
  }
  return { to: '/entrenamientos/sesiones', label: 'Sesiones', state: undefined }
}
