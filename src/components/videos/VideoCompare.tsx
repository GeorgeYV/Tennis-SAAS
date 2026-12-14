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
          onSelect={setBeforeId}
          videoRef={beforeRef}
        />
        <ComparePane
          id="after"
          label="Después"
          videos={videos}
          selected={after}
          url={after ? urls.get(after.storagePath) : undefined}
          onSelect={setAfterId}
          videoRef={afterRef}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button size="lg" onClick={() => both((video) => void video.play().catch(() => undefined))}>
          Reproducir
        </Button>
        <Button size="lg" variant="outline" onClick={() => both((video) => video.pause())}>
          Pausar
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() =>
            both((video) => {
              video.pause()
              video.currentTime = 0
            })
          }
        >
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
}

function ComparePane({ id, label, videos, selected, url, onSelect, videoRef }: ComparePaneProps) {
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
        <video ref={videoRef} src={url} controls playsInline preload="metadata" aria-label={label} className="w-full rounded-md bg-black" />
      ) : (
        <p className="rounded-md border-2 p-3 text-muted-foreground">No encontramos el archivo de este video.</p>
      )}
    </div>
  )
}
