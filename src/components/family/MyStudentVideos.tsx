import { useState } from 'react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { VideoClip } from '@/components/videos/VideoClip'
import { formatVideoDate } from '@/components/videos/videoFormat'
import { isNew } from '@/services/familyFeed'
import type { StudentVideo } from '@/services/videos'

import { NewBadge } from './NewBadge'

type MyStudentVideosProps = {
  studentId: string
  videos: StudentVideo[] // newest recording first
  previousVisit: string | null
}

// Videos of the student. Each one loads only when opened, to save data.
export function MyStudentVideos({ studentId, videos, previousVisit }: MyStudentVideosProps) {
  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">Videos</h2>
      {videos.length === 0 && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay videos.</p>}
      {videos.length >= 2 && (
        <Button asChild size="lg" variant="outline">
          <Link to={`/mi-alumno/${studentId}/videos/comparar`}>Comparar antes y después</Link>
        </Button>
      )}
      {videos.map((video) => (
        <VideoItem key={video.id} video={video} isNewItem={isNew(video.createdAt, previousVisit)} />
      ))}
    </section>
  )
}

// The clip (and its temporary link) is only requested once opened.
function VideoItem({ video, isNewItem }: { video: StudentVideo; isNewItem: boolean }) {
  const [opened, setOpened] = useState(false)
  return (
    <details className="rounded-lg border-2 p-4" onToggle={(e) => e.currentTarget.open && setOpened(true)}>
      <summary className="flex min-h-10 cursor-pointer items-center justify-between gap-2">
        <span>
          <span className="block text-lg font-semibold">{video.title}</span>
          <span className="text-muted-foreground">{formatVideoDate(video.recordedOn)}</span>
        </span>
        {isNewItem && <NewBadge />}
      </summary>
      {opened && (
        <div className="mt-3">
          <VideoClip path={video.storagePath} label={video.title} />
        </div>
      )}
    </details>
  )
}
