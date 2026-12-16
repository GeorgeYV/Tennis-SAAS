import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { studentSectionPath } from '@/components/students/studentSections'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { isSupportedVideo, MAX_VIDEO_BYTES, uploadVideo } from '@/services/videos'

import { toIsoDate } from './videoFormat'

export function NewVideoForm({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const navigate = useNavigate()
  // One id per file, title and date: a retry of the same upload after a lost
  // answer finds the stored video; any change starts a new upload.
  const [videoId, setVideoId] = useState(() => crypto.randomUUID())
  const newUpload = () => setVideoId(crypto.randomUUID())
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [recordedOn, setRecordedOn] = useState(() => toIsoDate(new Date()))
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const studentPath = studentSectionPath(studentId, 'videos')

  // Lets a slow upload skip navigation if the user already left.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function handleFile(selected: File | null) {
    setError(null)
    newUpload()
    setFile(null)
    if (!selected) return
    if (!isSupportedVideo(selected)) return setError('Formato no permitido. Usa un video MP4, MOV, WebM o 3GP.')
    if (selected.size > MAX_VIDEO_BYTES) return setError('El video pesa más de 50 MB. Recórtalo o grábalo más corto.')
    setFile(selected)
    // Usually the day it was recorded.
    if (selected.lastModified) setRecordedOn(toIsoDate(new Date(selected.lastModified)))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!membership) return
    if (!file) return setError('Elige un video.')
    if (title.trim() === '') return setError('Escribe un título, por ejemplo "Saque".')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(recordedOn) || recordedOn < '2000-01-01' || recordedOn > '2100-12-31')
      return setError('Elige una fecha válida para el video.')
    setUploading(true)
    try {
      await uploadVideo(membership.academy.id, studentId, videoId, { title: title.trim(), recordedOn, file })
      if (mounted.current) navigate(studentPath, { replace: true })
    } catch (err) {
      if (mounted.current) setError(toSpanishError(err))
    } finally {
      if (mounted.current) setUploading(false)
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5" noValidate>
      <fieldset disabled={uploading} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="video-file">Video (máximo 50 MB)</Label>
          <Input
            id="video-file"
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/3gpp,.mp4,.mov,.webm,.3gp"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <p className="text-sm text-muted-foreground">Mejor clips cortos (10 a 30 segundos) de un solo golpe o movimiento.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="video-title">Título</Label>
          <Input id="video-title" value={title} onChange={(e) => {
              setTitle(e.target.value)
              newUpload()
            }} maxLength={120} placeholder="Ej.: Saque, Revés a una mano" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="video-date">Fecha de grabación</Label>
          <Input id="video-date" type="date" value={recordedOn} onChange={(e) => {
              setRecordedOn(e.target.value)
              newUpload()
            }} />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="lg" className="flex-1" disabled={uploading}>
          {uploading ? 'Subiendo… no cierres esta pantalla' : 'Subir video'}
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={() => navigate(studentPath)} disabled={uploading}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
