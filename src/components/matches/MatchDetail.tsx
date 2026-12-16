import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadError } from '@/components/sessions/LoadError'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { deleteMatch, getMatch, updateMatch, type Match, type MatchInput } from '@/services/matches'

import { MatchForm } from './MatchForm'
import { MatchSummary } from './MatchSummary'

type MatchDetailProps = {
  studentId: string
  matchId: string
  // The student's page: "/alumnos/<id>" (staff) or "/mi-alumno/<id>" (family).
  basePath: string
  // Where to go after deleting (defaults to basePath).
  backPath?: string
}

// undefined = loading, null = not found.
type Loaded = Match | null | undefined

export function MatchDetail({ studentId, matchId, basePath, backPath }: MatchDetailProps) {
  const { session, membership } = useSession()
  const navigate = useNavigate()
  const academyId = membership?.academy.id ?? ''
  const isOwner = membership?.role === 'owner'
  const isFamily = membership?.role === 'player'
  const userId = session?.user.id
  const [match, setMatch] = useState<Loaded>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const studentPath = backPath ?? basePath

  // Only the newest read may update the screen (reads can finish out of order).
  const requestId = useRef(0)

  const load = useCallback(
    (isMounted: () => boolean = () => true) => {
      const id = ++requestId.current
      const isCurrent = () => isMounted() && id === requestId.current
      getMatch(academyId, matchId)
        .then((row) => {
          // A match of another student is treated as not found.
          if (isCurrent()) setMatch(row && row.studentId === studentId ? row : null)
        })
        .catch((err: unknown) => {
          if (isCurrent()) setLoadError(toSpanishError(err))
        })
    },
    [academyId, matchId, studentId],
  )

  // Lets a slow save or delete skip navigation if the user already left.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    load(() => !cancelled)
    return () => {
      cancelled = true
    }
  }, [load])

  function retry() {
    setLoadError(null)
    load()
  }

  if (loadError) return <LoadError message={loadError} onRetry={retry} />
  if (match === undefined) return <p className="text-muted-foreground">Cargando partido…</p>
  if (match === null) return <p className="rounded-lg border-2 p-4">No encontramos este partido.</p>

  const shown = match

  async function handleSave(values: MatchInput) {
    await updateMatch(academyId, studentId, matchId, values)
    if (!mounted.current) return
    // Show the saved values at once, so an edit opened before the reload
    // finishes does not start from the old ones.
    requestId.current++
    setMatch({ ...shown, ...values })
    setEditing(false)
    load(() => mounted.current)
  }

  async function handleDelete() {
    setDeleteError(null)
    setDeleting(true)
    try {
      await deleteMatch(academyId, studentId, matchId)
      if (mounted.current) navigate(studentPath, { replace: true })
    } catch (err) {
      // Gone: the delete went through even though its answer was lost.
      const stored = await getMatch(academyId, matchId).catch(() => undefined)
      if (!mounted.current) return
      if (stored === null) {
        navigate(studentPath, { replace: true })
        return
      }
      setDeleteError(toSpanishError(err))
      setDeleting(false)
    }
  }

  const isAuthor = userId !== undefined && match.createdBy === userId
  // Families manage only what they recorded. Staff edit what the staff
  // recorded, and may delete (not edit) what a family recorded.
  const canEdit = isFamily ? match.recordedByFamily && isAuthor : !match.recordedByFamily
  const canDelete = isFamily ? canEdit : isOwner || isAuthor || match.recordedByFamily

  return (
    <>
      <PageHeader title={`Partido contra ${match.opponent}`} />
      <Card>
        <CardContent className="flex flex-col gap-5">
          {editing ? (
            <MatchForm initial={match} submitLabel="Guardar cambios" onSubmit={handleSave} onCancel={() => setEditing(false)} />
          ) : (
            <>
              {match.recordedByFamily && <p className="text-sm font-semibold text-muted-foreground">Registrado por la familia</p>}
              <MatchSummary match={match} />
              {canEdit && (
                <Button size="lg" onClick={() => setEditing(true)} disabled={deleting}>
                  Editar partido
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {!editing && (canDelete || deleteError) && (
        <div className="mt-4 flex flex-col gap-3">
          {deleteError && (
            <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
              {deleteError}
            </p>
          )}
          {canDelete && (
            <ConfirmButton label="Eliminar partido" confirmLabel="Sí, eliminar" disabled={deleting} onConfirm={() => void handleDelete()} />
          )}
        </div>
      )}
    </>
  )
}
