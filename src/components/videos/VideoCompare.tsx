import { useEffect, useRef, useState, type RefObject } from 'react'

import { useSession } from '@/app/useSession'
import { LoadError } from '@/components/sessions/LoadError'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { toSpanishError } from '@/lib/errorMessage'
import { getVideoUrls, listStudentVideos, type StudentVideo } from '@/services/videos'

import { formatVideoDate } from './videoFormat'

const SPEEDS = [1, 0.5, 0.25]

// Two videos of the same student, "before" and "after", played together.
export function VideoCompare({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  // undefined = loading.
  const [videos, setVideos] = useState<StudentVideo[] | undefined>(undefined)
  const [urls, setUrls] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [beforeId, setBeforeId] = useState('')
  const [afterId, setAfterId] = useState('')
  const [speed, setSpeed] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const beforeRef = useRef<HTMLVideoElement>(null)
  const afterRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let cancelled = false
    listStudentVideos(academyId, studentId)
      .then(async (rows) => {
        const links = await getVideoUrls(rows.map((video) => video.storagePath))
        if (cancelled) return
        setVideos(rows)
        setUrls(links)
        // Default: the oldest as "before", the newest as "after".
        setBeforeId(rows.at(-1)?.id ?? '')
        setAfterId(rows[0]?.id ?? '')
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, studentId, attempt])

  // Paths of the two clips on screen now, read by renewals that finish later.
  const shownPaths = useRef<string[]>([])
  useEffect(() => {
    shownPaths.current = [beforeId, afterId]
      .map((id) => videos?.find((video) => video.id === id)?.storagePath)
      .filter((path): path is string => path !== undefined)
  })

  // The playback rate resets when a video changes, so apply it on every render.
  useEffect(() => {
    for (const video of [beforeRef.current, afterRef.current]) {
      if (video) {
        video.defaultPlaybackRate = speed
        video.playbackRate = speed
      }
    }
  })

  function retry() {
    setError(null)
    setAttempt((n) => n + 1)
  }

  function both(action: (video: HTMLVideoElement) => void) {
    for (const video of [beforeRef.current, afterRef.current]) {
      if (video) action(video)
    }
  }

  // "Reproducir" plays both clips together. play() is called inside the tap
  // (Safari only allows sound after a tap); if one clip then stops to load,
  // the other waits for it and both resume once both can play.
  const together = useRef(false)
  const [playBlocked, setPlayBlocked] = useState(false)

  function playClips() {
    both((video) =>
      void video.play().catch((err: unknown) => {
        // The browser refused to start: ask for another tap.
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          together.current = false
          setPlayBlocked(true)
        }
      }),
    )
  }

  function startIfReady() {
    const clips = [beforeRef.current, afterRef.current]
    if (!together.current || clips.some((video) => !video || video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA)) return
    playClips()
  }

  function playBoth() {
    together.current = true
    setPlayBlocked(false)
    playClips()
  }

  function stopBoth(restart: boolean) {
    together.current = false
    both((video) => {
      video.pause()
      if (restart) video.currentTime = 0
    })
  }

  // A new clip starts from 0, so the pair is no longer aligned: stop both.
  function select(setter: (id: string) => void, id: string) {
    stopBoth(true)
    setter(id)
  }

  function handleWaiting(stalled: HTMLVideoElement) {
    if (together.current) both((video) => video !== stalled && video.pause())
  }

  // Temporary links expire after 15 minutes: on a playback error, ask for a new
  // one (at most once a minute per video, so a broken file cannot loop).
  const renewedAt = useRef(new Map<string, number>())

  function renewUrl(path: string) {
    const last = renewedAt.current.get(path) ?? 0
    if (Date.now() - last < 60_000) return
    renewedAt.current.set(path, Date.now())
    // The renewed clip restarts from 0: restart both to keep them aligned.
    stopBoth(true)
    getVideoUrls([path])
      .then((fresh) => {
        const url = fresh.get(path)
        if (!url) return
        // Stop again if the clip is still on screen: "Reproducir" may have
        // been tapped while waiting. A clip no longer shown leaves the pair alone.
        if (shownPaths.current.includes(path)) stopBoth(true)
        setUrls((current) => new Map(current).set(path, url))
      })
      .catch(() => undefined)
  }

  const paneEvents = {
    onCanPlay: startIfReady,
    onWaiting: handleWaiting,
    onEnded: () => {
      together.current = false
    },
    onError: renewUrl,
  }

  if (error) return <LoadError message={error} onRetry={retry} />
  if (videos === undefined) return <p className="text-muted-foreground">Cargando videos…</p>
  if (videos.length < 2) return <p className="rounded-lg border-2 p-4">Hacen falta al menos dos videos para comparar.</p>

  const before = videos.find((video) => video.id === beforeId)
  const after = videos.find((video) => video.id === afterId)

  return (
    <div className="flex flex-col gap-5">
      {/* Side by side even on phones, so both clips are visible while they play. */}
      <div className="grid grid-cols-2 gap-2 md:gap-4">
        <ComparePane
          id="before"
          label="Antes"
          videos={videos}
          selected={before}
          url={before ? urls.get(before.storagePath) : undefined}
          onSelect={(id) => select(setBeforeId, id)}
          videoRef={beforeRef}
          {...paneEvents}
        />
        <ComparePane
          id="after"
          label="Después"
          videos={videos}
          selected={after}
          url={after ? urls.get(after.storagePath) : undefined}
          onSelect={(id) => select(setAfterId, id)}
          videoRef={afterRef}
          {...paneEvents}
        />
      </div>

      {playBlocked && (
        <p role="alert" className="rounded-md border-2 p-3 font-semibold">
          El navegador no dejó empezar los videos. Toca «Reproducir» otra vez.
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Button size="lg" onClick={playBoth}>
          Reproducir
        </Button>
        <Button size="lg" variant="outline" onClick={() => stopBoth(false)}>
          Pausar
        </Button>
        <Button size="lg" variant="outline" onClick={() => stopBoth(true)}>
          Al inicio
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-base font-semibold">Velocidad</span>
        <div role="group" aria-label="Velocidad" className="grid grid-cols-3 gap-2">
          {SPEEDS.map((value) => (
            <Button
              key={value}
              type="button"
              variant={speed === value ? 'default' : 'outline'}
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
            >
              {value === 1 ? 'Normal' : `${value}x`}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

type ComparePaneProps = {
  id: string
  label: string
  videos: StudentVideo[]
  selected: StudentVideo | undefined
  url: string | undefined
  onSelect: (id: string) => void
  videoRef: RefObject<HTMLVideoElement | null>
  onCanPlay: () => void
  onWaiting: (video: HTMLVideoElement) => void
  onEnded: () => void
  onError: (path: string) => void
}

function ComparePane({ id, label, videos, selected, url, onSelect, videoRef, onCanPlay, onWaiting, onEnded, onError }: ComparePaneProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`compare-${id}`} className="text-lg font-bold">
        {label}
      </Label>
      <NativeSelect id={`compare-${id}`} value={selected?.id ?? ''} onChange={(e) => onSelect(e.target.value)}>
        {videos.map((video) => (
          <option key={video.id} value={video.id}>
            {formatVideoDate(video.recordedOn)} · {video.title}
          </option>
        ))}
      </NativeSelect>
      {url ? (
        <video
          ref={videoRef}
          src={url}
          controls
          playsInline
          preload="auto"
          aria-label={label}
          className="w-full rounded-md bg-black"
          onCanPlay={onCanPlay}
          onWaiting={(e) => onWaiting(e.currentTarget)}
          onEnded={onEnded}
          onError={() => selected && onError(selected.storagePath)}
        />
      ) : (
        <p className="rounded-md border-2 p-3 text-muted-foreground">No encontramos el archivo de este video.</p>
      )}
    </div>
  )
}
