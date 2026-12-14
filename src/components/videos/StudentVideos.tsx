import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { LoadError } from '@/components/sessions/LoadError'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { deleteVideo, listStudentVideos, type StudentVideo } from '@/services/videos'

import { formatVideoDate } from './videoFormat'
import { VideoClip } from './VideoClip'

type StudentVideosProps = {
  academyId: string
  studentId: string
  canCreate: boolean
}

// "Videos" section of the student page: upload, watch one, or compare two.
export function StudentVideos({ academyId, studentId, canCreate }: StudentVideosProps) {
  const { membership } = useSession()
  const isOwner = membership?.role === 'owner'
  // undefined = loading.
  const [videos, setVideos] = useState<StudentVideo[] | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const load = useCallback(
    (isCurrent: () => boolean = () => true) => {
      listStudentVideos(academyId, studentId)
        .then((rows) => {
          if (isCurrent()) setVideos(rows)
        })
        .catch((err: unknown) => {
          if (isCurrent()) setError(toSpanishError(err))
        })
    },
    [academyId, studentId],
  )

  useEffect(() => {
    let cancelled = false
    load(() => !cancelled)
    return () => {
      cancelled = true
    }
  }, [load])

  function retry() {
    setError(null)
    load()
  }

  async function handleDelete(videoId: string) {
    setDeleteError(null)
    setDeleting(videoId)
    try {
      await deleteVideo(academyId, studentId, videoId)
    } catch (err) {
      setDeleteError(toSpanishError(err))
    }
    setDeleting(null)
    load()
  }

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Videos</h2>
      {canCreate && (
        <Button asChild size="lg">
          <Link to={`/alumnos/${studentId}/videos/nuevo`}>+ Subir video</Link>
        </Button>
      )}
      {videos && videos.length >= 2 && (
        <Button asChild size="lg" variant="outline">
          <Link to={`/alumnos/${studentId}/videos/comparar`}>Comparar antes y después</Link>
        </Button>
      )}

      {error && <LoadError message={error} onRetry={retry} />}
      {deleteError && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {deleteError}
        </p>
      )}
      {!error && videos === undefined && <p className="text-muted-foreground">Cargando videos…</p>}
      {videos?.length === 0 && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay videos.</p>}

      {videos && videos.length > 0 && (
        <ul className="flex flex-col gap-3">
          {videos.map((video) => (
            <li key={video.id} className="flex flex-col gap-3 rounded-lg border-2 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-lg font-semibold">{video.title}</span>
                  <span className="text-sm text-muted-foreground">{formatVideoDate(video.recordedOn)}</span>
                </span>
                <Button
                  variant="outline"
                  aria-expanded={openId === video.id}
                  onClick={() => setOpenId((current) => (current === video.id ? null : video.id))}
                >
                  {openId === video.id ? 'Cerrar' : 'Ver'}
                </Button>
              </div>
              {openId === video.id && <VideoClip path={video.storagePath} label={video.title} />}
              {isOwner && (
                <ConfirmButton
                  label="Eliminar video"
                  confirmLabel="Sí, eliminar"
                  disabled={deleting !== null}
                  onConfirm={() => void handleDelete(video.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
