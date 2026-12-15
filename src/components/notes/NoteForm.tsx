import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSpanishError } from '@/lib/errorMessage'
import { createNote } from '@/services/notes'

type NoteFormProps = {
  academyId: string
  studentId: string
  sessionId: string | null
  label: string
  onSaved: () => void
  onCancel?: () => void
  // Lets the parent lock controls that would close this form mid-save.
  onSavingChange?: (saving: boolean) => void
}

// Short note. The phone keyboard's microphone can dictate into it.
export function NoteForm({ academyId, studentId, sessionId, label, onSaved, onCancel, onSavingChange }: NoteFormProps) {
  // One id per note: a retry after a lost answer finds the stored note.
  const [noteId, setNoteId] = useState(() => crypto.randomUUID())
  const [body, setBody] = useState('')
  // Off by default: the coach decides note by note.
  const [shared, setShared] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fieldId = `note-${studentId}`

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const text = body.trim()
    if (text === '') return setError('Escribe la nota.')
    setSaving(true)
    onSavingChange?.(true)
    try {
      await createNote(academyId, noteId, { studentId, sessionId, body: text, sharedWithFamily: shared })
      setBody('')
      setShared(false)
      setNoteId(crypto.randomUUID())
      onSaved()
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSaving(false)
      onSavingChange?.(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      <Label htmlFor={fieldId}>{label}</Label>
      <Textarea
        id={fieldId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1000}
        rows={3}
        disabled={saving}
        placeholder="Escribe o dicta con el micrófono del teclado…"
      />
      <label className="flex min-h-12 items-center gap-3 text-base font-semibold">
        <input
          type="checkbox"
          checked={shared}
          onChange={(e) => setShared(e.target.checked)}
          disabled={saving}
          className="size-6 accent-primary"
        />
        Compartir con la familia
      </label>
      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar nota'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cerrar
          </Button>
        )}
      </div>
    </form>
  )
}
