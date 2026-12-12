import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toSpanishError } from '@/lib/errorMessage'
import { listStudents, type Student } from '@/services/students'

import { StudentListItem } from './StudentListItem'
import { fullName, normalizeForSearch } from './studentFormat'

// Student list with search and a toggle for deactivated students.
export function StudentsList() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const [students, setStudents] = useState<Student[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listStudents(academyId)
      .then((rows) => {
        if (cancelled) return
        setStudents(rows)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, attempt])

  const visible = useMemo(() => {
    const needle = normalizeForSearch(query.trim())
    return (students ?? []).filter(
      (s) => (showInactive || s.isActive) && (!needle || normalizeForSearch(fullName(s)).includes(needle)),
    )
  }, [students, query, showInactive])

  const inactiveCount = students?.filter((s) => !s.isActive).length ?? 0

  return (
    <div className="flex flex-col gap-4">
      <Button asChild size="lg">
        <Link to="/alumnos/nuevo">
          <Plus aria-hidden /> Nuevo alumno
        </Link>
      </Button>

      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar por nombre"
        aria-label="Buscar alumno por nombre"
      />

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">{error}</p>
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </Button>
        </div>
      )}
      {students === null && !error && <p className="text-muted-foreground">Cargando alumnos…</p>}
      {students?.length === 0 && <p className="text-muted-foreground">Todavía no hay alumnos. Añade el primero.</p>}
      {students && students.length > 0 && visible.length === 0 && (
        <p className="text-muted-foreground">
          {query.trim() ? 'Ningún alumno coincide con la búsqueda.' : 'No hay alumnos activos.'}
        </p>
      )}

      {visible.length > 0 && (
        <ul className="flex flex-col gap-3">
          {visible.map((student) => (
            <StudentListItem key={student.id} student={student} />
          ))}
        </ul>
      )}

      {inactiveCount > 0 && (
        <Button variant="ghost" onClick={() => setShowInactive((v) => !v)}>
          {showInactive ? 'Ocultar alumnos de baja' : `Mostrar alumnos de baja (${inactiveCount})`}
        </Button>
      )}
    </div>
  )
}
