import { useCallback, useEffect, useRef, useState } from 'react'

import { ConfirmButton } from '@/components/common/ConfirmButton'
import { InvitationItem } from '@/components/coaches/InvitationItem'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import type { Invitation } from '@/services/coaches'
import {
  createStudentCode,
  listFamilyMembers,
  listStudentCodes,
  removeFamilyMember,
  revokeStudentCode,
  type FamilyMember,
} from '@/services/family'

type StudentFamilySectionProps = {
  academyId: string
  studentId: string
  // Codes can only be created for active students.
  canInvite: boolean
}

type Data = { members: FamilyMember[]; codes: Invitation[] }

function loadData(academyId: string, studentId: string): Promise<Data> {
  return Promise.all([listFamilyMembers(academyId, studentId), listStudentCodes(academyId, studentId)]).then(
    ([members, codes]) => ({ members, codes }),
  )
}

// Staff section on the student page: family accounts that follow this
// student, and the one-time codes to link new ones.
export function StudentFamilySection({ academyId, studentId, canInvite }: StudentFamilySectionProps) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current
    try {
      const result = await loadData(academyId, studentId)
      if (loadId !== latestLoad.current) return
      setData(result)
      setLoadError(null)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [academyId, studentId])

  useEffect(() => {
    const loadId = ++latestLoad.current
    loadData(academyId, studentId)
      .then((result) => {
        if (loadId === latestLoad.current) setData(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [academyId, studentId])

  // Runs a change, then always refreshes (a failed request may still have
  // been saved).
  async function run(action: () => Promise<unknown>) {
    setError(null)
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(toSpanishError(err))
    }
    await reload()
    setBusy(false)
  }

  return (
    <section className="mt-8 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Acceso de la familia</h2>
      <p className="text-muted-foreground">
        Genera un código y envíaselo al padre, la madre o al alumno. Tendrá que crear su cuenta y escribir el código
        en "Tengo un código". Cada código sirve una vez y caduca en 7 días.
      </p>
      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      {loadError && (
        <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">No se pudo cargar el acceso de la familia. {loadError}</p>
          <Button variant="outline" onClick={() => void reload()}>
            Reintentar
          </Button>
        </div>
      )}
      {data === null && !loadError && <p className="text-muted-foreground">Cargando…</p>}

      {data && (
        <>
          {data.members.length === 0 ? (
            <p className="text-muted-foreground">Nadie de la familia tiene acceso todavía.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.members.map((member) => (
                <li key={member.userId} className="flex flex-col gap-3 rounded-lg border-2 p-4">
                  <p className="text-lg font-bold">{member.displayName ?? 'Familiar sin nombre'}</p>
                  <ConfirmButton
                    label="Quitar acceso"
                    confirmLabel="Sí, quitar"
                    disabled={busy}
                    onConfirm={() => void run(() => removeFamilyMember(academyId, studentId, member.userId))}
                  />
                </li>
              ))}
            </ul>
          )}

          {data.codes.length > 0 && (
            <ul className="flex flex-col gap-3">
              {data.codes.map((code) => (
                <InvitationItem
                  key={code.id}
                  invitation={code}
                  busy={busy}
                  onRevoke={(id) => void run(() => revokeStudentCode(academyId, id))}
                />
              ))}
            </ul>
          )}

          {canInvite && (
            <Button size="lg" disabled={busy} onClick={() => void run(() => createStudentCode(academyId, studentId))}>
              {busy ? 'Un momento…' : 'Generar código para la familia'}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
