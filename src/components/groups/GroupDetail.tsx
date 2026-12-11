import { useCallback, useEffect, useRef, useState } from 'react'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import {
  addGroupStudent,
  addSchedule,
  getGroup,
  removeGroupStudent,
  removeSchedule,
  setGroupActive,
  updateGroup,
  type Group,
  type GroupInput,
} from '@/services/groups'
import { listStudents, type Student } from '@/services/students'

import { GroupForm } from './GroupForm'
import { GroupSchedules } from './GroupSchedules'
import { GroupStudents } from './GroupStudents'
import { findCoachName, findCourtName } from './groupFormat'
import { useGroupOptions } from './useGroupOptions'

// undefined = loading, null = not found.
type Loaded = { group: Group; students: Student[] } | null | undefined

async function fetchGroupData(academyId: string, groupId: string): Promise<Loaded> {
  const [group, students] = await Promise.all([getGroup(academyId, groupId), listStudents(academyId)])
  return group ? { group, students } : null
}

export function GroupDetail({ groupId }: { groupId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const isOwner = membership?.role === 'owner'
  const { options, error: optionsError, retry: retryOptions } = useGroupOptions(academyId)
  const [data, setData] = useState<Loaded>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadError, setReloadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  // Only the newest request may update the screen.
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const id = ++requestId.current
    try {
      const next = await fetchGroupData(academyId, groupId)
      if (id !== requestId.current) return
      setData(next)
      setLoadError(null)
      setReloadError(null)
    } catch (err) {
      if (id !== requestId.current) return
      if (data) setReloadError(toSpanishError(err))
      else setLoadError(toSpanishError(err))
    }
  }, [academyId, groupId, data])

  useEffect(() => {
    let cancelled = false
    const id = ++requestId.current
    const isCurrent = () => !cancelled && id === requestId.current
    fetchGroupData(academyId, groupId)
      .then((next) => {
        if (isCurrent()) setData(next)
      })
      .catch((err: unknown) => {
        if (isCurrent()) setLoadError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, groupId])

  // Runs a change and always reloads: the server may have stored it even if
  // the answer was lost. Returns an error message for the section to show.
  // A ref blocks a second tap before the buttons re-render as disabled.
  const inFlight = useRef(false)
  const runRaw = useCallback(
    async (action: () => Promise<void>): Promise<unknown> => {
      if (inFlight.current) return null
      inFlight.current = true
      setBusy(true)
      let failure: unknown = null
      try {
        await action()
      } catch (err) {
        failure = err
      }
      await load()
      inFlight.current = false
      setBusy(false)
      return failure
    },
    [load],
  )
  const run = useCallback(
    async (action: () => Promise<void>): Promise<string | null> => {
      const failure = await runRaw(action)
      return failure ? toSpanishError(failure) : null
    },
    [runRaw],
  )

  if (loadError || optionsError) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
        <p className="font-semibold text-destructive">{loadError ?? optionsError}</p>
        <Button
          variant="outline"
          onClick={() => {
            if (optionsError) retryOptions()
            if (loadError) void load()
          }}
        >
          Reintentar
        </Button>
      </div>
    )
  }
  if (data === undefined || !options) return <p className="text-muted-foreground">Cargando grupo…</p>
  if (data === null) return <p className="rounded-lg border-2 p-4">No encontramos este grupo.</p>

  const { group, students } = data
  // While a reload is failing the screen may be out of date, so changes wait.
  const locked = busy || reloadError !== null
  const coachName =
    findCoachName(options.coaches, group.coachMembershipId) ?? (group.coachMembershipId ? 'Entrenador actual' : null)
  const courtName = findCourtName(options.courts, group.courtId)

  // The form shows the error itself, so it gets the original one.
  async function handleSave(values: GroupInput) {
    const failure = await runRaw(async () => {
      await updateGroup(academyId, groupId, values)
      setEditing(false)
    })
    if (failure) throw failure
  }

  async function handleToggleActive(isActive: boolean) {
    setActionError(await run(() => setGroupActive(academyId, groupId, isActive)))
  }

  return (
    <>
      <PageHeader title={group.name} description={group.isActive ? undefined : 'Grupo archivado'} />
      {reloadError && (
        <div role="alert" className="mb-4 flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">No se pudieron recargar los datos. {reloadError}</p>
          <Button variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <Card>
          <CardContent className="flex flex-col gap-4">
            {editing ? (
              <GroupForm
                initial={group}
                options={options}
                locked={locked}
                submitLabel="Guardar cambios"
                onSubmit={handleSave}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-lg">
                  <dt className="text-muted-foreground">Entrenador</dt>
                  <dd className="font-semibold">{coachName ?? 'Sin asignar'}</dd>
                  <dt className="text-muted-foreground">Cancha</dt>
                  <dd className="font-semibold">{courtName ?? 'Sin asignar'}</dd>
                </dl>
                <Button size="lg" onClick={() => setEditing(true)} disabled={locked}>
                  Editar grupo
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <GroupSchedules
          schedules={group.schedules}
          locked={locked}
          onAdd={(slot) => run(() => addSchedule(academyId, groupId, slot))}
          onRemove={(scheduleId) => run(() => removeSchedule(academyId, scheduleId))}
        />

        <GroupStudents
          memberIds={group.studentIds}
          students={students}
          locked={locked}
          onAdd={(studentId) => run(() => addGroupStudent(academyId, groupId, studentId))}
          onRemove={(studentId) => run(() => removeGroupStudent(academyId, groupId, studentId))}
        />

        {isOwner && !editing && (
          <div className="flex flex-col gap-3 border-t-2 pt-5">
            {actionError && (
              <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                {actionError}
              </p>
            )}
            {group.isActive ? (
              <ConfirmButton
                label="Archivar grupo"
                confirmLabel="Sí, archivar"
                disabled={locked}
                onConfirm={() => void handleToggleActive(false)}
              />
            ) : (
              <Button variant="outline" disabled={locked} onClick={() => void handleToggleActive(true)}>
                Reactivar grupo
              </Button>
            )}
            <p className="text-sm text-muted-foreground">
              Un grupo archivado no se borra: conserva su horario y sus alumnos, y puedes reactivarlo.
            </p>
          </div>
        )}
      </div>
    </>
  )
}
