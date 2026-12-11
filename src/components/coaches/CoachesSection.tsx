import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import {
  createInvitation,
  listCoaches,
  listPendingInvitations,
  removeCoach,
  revokeInvitation,
  type Coach,
  type Invitation,
} from '@/services/coaches'

import { CoachItem } from './CoachItem'
import { InvitationItem } from './InvitationItem'

type CoachesSectionProps = {
  academyId: string
}

type Data = { coaches: Coach[]; invitations: Invitation[] }

function loadData(academyId: string): Promise<Data> {
  return Promise.all([listCoaches(academyId), listPendingInvitations(academyId)]).then(
    ([coaches, invitations]) => ({ coaches, invitations }),
  )
}

// Owner-only section in Settings: coach roster and invitation codes.
// Render with key={academyId} so switching academy starts from a clean state.
export function CoachesSection({ academyId }: CoachesSectionProps) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  // Loads the lists; a failure is shown as a "could not load" message.
  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current
    try {
      const result = await loadData(academyId)
      if (loadId !== latestLoad.current) return
      setData(result)
      setLoadError(null)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [academyId])

  useEffect(() => {
    const loadId = ++latestLoad.current
    loadData(academyId)
      .then((result) => {
        if (loadId === latestLoad.current) setData(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [academyId])

  // Runs a change, then always refreshes (a failed request may still have
  // been saved). A refresh failure is reported apart, so a change that
  // worked is never shown as failed.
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
    <Card>
      <CardHeader>
        <CardTitle>Entrenadores</CardTitle>
        <CardDescription>
          Para añadir un entrenador, genera un código y envíaselo. Tendrá que crear su cuenta y escribir el código
          en "Unirme a una academia". Cada código sirve una vez y caduca en 7 días.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {error && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {error}
          </p>
        )}
        {loadError && (
          <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
            <p className="font-semibold text-destructive">No se pudo cargar la lista. {loadError}</p>
            <Button variant="outline" onClick={() => void reload()}>
              Reintentar
            </Button>
          </div>
        )}
        {data === null && !loadError && <p className="text-muted-foreground">Cargando entrenadores…</p>}

        {data && (
          <>
            {data.coaches.length === 0 ? (
              <p className="text-muted-foreground">Todavía no hay entrenadores en la academia.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.coaches.map((coach) => (
                  <CoachItem
                    key={coach.membershipId}
                    coach={coach}
                    busy={busy}
                    onRemove={(id) => run(() => removeCoach(academyId, id))}
                  />
                ))}
              </ul>
            )}

            <div className="flex flex-col gap-3 border-t-2 pt-5">
              <h3 className="text-lg font-bold">Códigos de invitación</h3>
              {data.invitations.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {data.invitations.map((invitation) => (
                    <InvitationItem
                      key={invitation.id}
                      invitation={invitation}
                      busy={busy}
                      onRevoke={(id) => run(() => revokeInvitation(academyId, id))}
                    />
                  ))}
                </ul>
              )}
              <Button size="lg" disabled={busy} onClick={() => run(() => createInvitation(academyId))}>
                {busy ? 'Un momento…' : 'Generar código de invitación'}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
