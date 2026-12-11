import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listGroups, type Group } from '@/services/groups'

import { GroupListItem } from './GroupListItem'
import { useGroupOptions } from './useGroupOptions'

// Group list. Coach and court names are extra detail: if they fail to load,
// the list still shows.
export function GroupsList() {
  const { membership } = useSession()
  const academyId = membership?.academy.id
  const { options } = useGroupOptions(academyId)
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!academyId) return
    let cancelled = false
    listGroups(academyId)
      .then((rows) => {
        if (cancelled) return
        setGroups(rows)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, attempt])

  const visible = (groups ?? []).filter((g) => showArchived || g.isActive)
  const archivedCount = groups?.filter((g) => !g.isActive).length ?? 0

  return (
    <div className="flex flex-col gap-4">
      <Button asChild size="lg">
        <Link to="/alumnos/grupos/nuevo">
          <Plus aria-hidden /> Nuevo grupo
        </Link>
      </Button>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">{error}</p>
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </Button>
        </div>
      )}
      {groups === null && !error && <p className="text-muted-foreground">Cargando grupos…</p>}
      {groups?.length === 0 && <p className="text-muted-foreground">Todavía no hay grupos. Crea el primero.</p>}
      {groups && groups.length > 0 && visible.length === 0 && (
        <p className="text-muted-foreground">No hay grupos activos.</p>
      )}

      {visible.length > 0 && (
        <ul className="flex flex-col gap-3">
          {visible.map((group) => (
            <GroupListItem key={group.id} group={group} options={options} />
          ))}
        </ul>
      )}

      {archivedCount > 0 && (
        <Button variant="ghost" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? 'Ocultar grupos archivados' : `Mostrar grupos archivados (${archivedCount})`}
        </Button>
      )}
    </div>
  )
}
