import { isNew, type SharedNote } from '@/services/familyFeed'

import { NewBadge } from './NewBadge'

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium' })

// Notes the coaches chose to share with the family, newest first.
export function MyStudentNotes({ notes, previousVisit }: { notes: SharedNote[]; previousVisit: string | null }) {
  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">Notas del entrenador</h2>
      {notes.length === 0 ? (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay notas compartidas.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-2 rounded-lg border-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">{dateFormat.format(new Date(note.createdAt))}</p>
                {isNew(note.sharedAt, previousVisit) && <NewBadge />}
              </div>
              <p className="text-lg whitespace-pre-line">{note.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
