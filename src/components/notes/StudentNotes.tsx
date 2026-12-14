import { useCallback, useEffect, useRef, useState } from 'react'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { LoadError } from '@/components/sessions/LoadError'
import { toSpanishError } from '@/lib/errorMessage'
import { deleteNote, listStudentNotes, type StudentNote } from '@/services/notes'

import { NoteForm } from './NoteForm'

const dateTimeFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' })

type StudentNotesProps = {
  academyId: string
  studentId: string
  canWrite: boolean
}

// "Notas" section of the student page: add a note and see all of them.
export function StudentNotes({ academyId, studentId, canWrite }: StudentNotesProps) {
  const { session, membership } = useSession()
  const userId = session?.user.id
  const isOwner = membership?.role === 'owner'
  // undefined = loading.
  const [notes, setNotes] = useState<StudentNote[] | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  // Only the newest request may update the screen.
  const requestId = useRef(0)

  const load = useCallback(
    (isMounted: () => boolean = () => true) => {
      const id = ++requestId.current
      const isCurrent = () => isMounted() && id === requestId.current
      listStudentNotes(academyId, studentId)
        .then((rows) => {
          if (isCurrent()) {
            setNotes(rows)
            setLoadError(null)
          }
        })
        .catch((err: unknown) => {
          if (isCurrent()) setLoadError(toSpanishError(err))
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

  async function handleDelete(noteId: string) {
    setDeleteError(null)
    setDeleting(noteId)
    try {
      await deleteNote(academyId, noteId)
    } catch (err) {
      setDeleteError(toSpanishError(err))
    }
    setDeleting(null)
    load()
  }

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Notas</h2>
      {canWrite && <NoteForm academyId={academyId} studentId={studentId} sessionId={null} label="Nueva nota" onSaved={() => load()} />}

      {loadError && <LoadError message={loadError} onRetry={() => load()} />}
      {deleteError && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {deleteError}
        </p>
      )}
      {!loadError && notes === undefined && <p className="text-muted-foreground">Cargando notas…</p>}
      {notes?.length === 0 && <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay notas.</p>}

      {notes && notes.length > 0 && (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-2 rounded-lg border-2 p-3">
              <p className="text-sm text-muted-foreground">
                {dateTimeFormat.format(new Date(note.createdAt))} · {note.authorName ?? 'Entrenador anterior'}
                {note.sessionId && ' · En clase'}
              </p>
              <p className="text-lg whitespace-pre-line">{note.body}</p>
              {(isOwner || (userId && note.createdBy === userId)) && (
                <ConfirmButton
                  label="Borrar nota"
                  confirmLabel="Sí, borrar"
                  disabled={deleting !== null}
                  onConfirm={() => void handleDelete(note.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
