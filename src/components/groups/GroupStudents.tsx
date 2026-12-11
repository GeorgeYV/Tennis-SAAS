import { Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { fullName, normalizeForSearch } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Student } from '@/services/students'

type GroupStudentsProps = {
  memberIds: string[]
  students: Student[]
  locked: boolean
  onAdd: (studentId: string) => Promise<string | null>
  onRemove: (studentId: string) => Promise<string | null>
}

const MAX_RESULTS = 8

// Students of a group, plus a search to add active students.
export function GroupStudents({ memberIds, students, locked, onAdd, onRemove }: GroupStudentsProps) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  const members = useMemo(() => {
    const byId = new Map(students.map((s) => [s.id, s]))
    return memberIds
      .map((id) => byId.get(id))
      .filter((s): s is Student => s !== undefined)
      .sort((a, b) => fullName(a).localeCompare(fullName(b), 'es'))
  }, [memberIds, students])

  const candidates = useMemo(() => {
    const needle = normalizeForSearch(query.trim())
    if (!needle) return []
    const inGroup = new Set(memberIds)
    return students
      .filter((s) => s.isActive && !inGroup.has(s.id) && normalizeForSearch(fullName(s)).includes(needle))
      .slice(0, MAX_RESULTS)
  }, [query, memberIds, students])

  async function run(action: Promise<string | null>) {
    setError(null)
    setError(await action)
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Alumnos del grupo ({members.length})</h2>
      {members.length === 0 ? (
        <p className="text-muted-foreground">Aún no hay alumnos en este grupo.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {members.map((student) => (
            <li
              key={student.id}
              className={`flex min-h-14 items-center gap-3 rounded-lg border-2 px-4 ${student.isActive ? '' : 'opacity-60'}`}
            >
              <span className="flex-1 truncate text-lg font-semibold">
                {fullName(student)}
                {student.isActive ? '' : ' (de baja)'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar a ${fullName(student)} del grupo`}
                disabled={locked}
                onClick={() => void run(onRemove(student.id))}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 rounded-lg border-2 border-dashed p-4">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar alumno para añadir"
          aria-label="Buscar alumno para añadir al grupo"
          disabled={locked}
        />
        {query.trim() && candidates.length === 0 && (
          <p className="text-muted-foreground">No hay alumnos activos que coincidan.</p>
        )}
        {candidates.length > 0 && (
          <ul className="flex flex-col gap-2">
            {candidates.map((student) => (
              <li key={student.id}>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full justify-start"
                  disabled={locked}
                  onClick={() => void run(onAdd(student.id))}
                >
                  <Plus aria-hidden /> {fullName(student)}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
