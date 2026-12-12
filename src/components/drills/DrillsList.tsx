import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { normalizeForSearch } from '@/components/students/studentFormat'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toSpanishError } from '@/lib/errorMessage'
import { listDrills, type Drill, type DrillFocus } from '@/services/drills'

import { DrillListItem } from './DrillListItem'
import { FocusFilter } from './FocusFilter'

// Drill library with search, focus filter and a toggle for archived drills.
export function DrillsList() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const [drills, setDrills] = useState<Drill[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<DrillFocus | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listDrills(academyId)
      .then((rows) => {
        if (cancelled) return
        setDrills(rows)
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
    return (drills ?? []).filter(
      (d) =>
        (showArchived || d.isActive) &&
        (focus === null || d.focus === focus) &&
        (!needle || normalizeForSearch(d.name).includes(needle)),
    )
  }, [drills, query, focus, showArchived])

  const archivedCount = drills?.filter((d) => !d.isActive).length ?? 0
  const filtering = query.trim() !== '' || focus !== null

  return (
    <div className="flex flex-col gap-4">
      <Button asChild size="lg">
        <Link to="/entrenamientos/ejercicios/nuevo">
          <Plus aria-hidden /> Nuevo ejercicio
        </Link>
      </Button>

      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar ejercicio"
        aria-label="Buscar ejercicio por nombre"
      />
      <FocusFilter value={focus} onChange={setFocus} />

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">{error}</p>
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </Button>
        </div>
      )}
      {drills === null && !error && <p className="text-muted-foreground">Cargando ejercicios…</p>}
      {drills?.length === 0 && <p className="text-muted-foreground">Todavía no hay ejercicios. Añade el primero.</p>}
      {drills && drills.length > 0 && visible.length === 0 && (
        <p className="text-muted-foreground">
          {filtering ? 'Ningún ejercicio coincide con la búsqueda.' : 'No hay ejercicios activos.'}
        </p>
      )}

      {visible.length > 0 && (
        <ul className="flex flex-col gap-3">
          {visible.map((drill) => (
            <DrillListItem key={drill.id} drill={drill} />
          ))}
        </ul>
      )}

      {archivedCount > 0 && (
        <Button variant="ghost" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? 'Ocultar ejercicios archivados' : `Mostrar ejercicios archivados (${archivedCount})`}
        </Button>
      )}
    </div>
  )
}
