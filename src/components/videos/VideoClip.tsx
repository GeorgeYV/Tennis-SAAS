import { useEffect, useRef, useState } from 'react'

import { toSpanishError } from '@/lib/errorMessage'
import { getVideoUrls } from '@/services/videos'

// Plays one private video through a temporary link.
export function VideoClip({ path, label }: { path: string; label: string }) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Temporary links expire after 15 minutes: renew once a minute at most.
  const renewedAt = useRef(0)

  function renew() {
    if (Date.now() - renewedAt.current < 60_000) return
    renewedAt.current = Date.now()
    getVideoUrls([path])
      .then((urls) => {
        const fresh = urls.get(path)
        if (fresh) setUrl(fresh)
      })
      .catch(() => undefined)
  }

  useEffect(() => {
    let cancelled = false
    getVideoUrls([path])
      .then((urls) => {
        if (cancelled) return
        const found = urls.get(path)
        if (found) setUrl(found)
        else setError('No encontramos el archivo de este video.')
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [path])

  if (error) return <p className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">{error}</p>
  if (!url) return <p className="text-muted-foreground">Cargando video…</p>
  return <video src={url} controls playsInline preload="metadata" aria-label={label} className="w-full rounded-md bg-black" onError={renew} />
}
