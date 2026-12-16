import { useState } from 'react'
import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'

type FinishClassProps = {
  // Students still without a mark, and whether a mark is still saving.
  unmarked: number
  busy: boolean
}

// Closes the class view and goes back to Today. Marks are saved on each
// tap, so there is nothing left to save; it only warns about students
// nobody marked yet.
export function FinishClass({ unmarked, busy }: FinishClassProps) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  function finish() {
    if (unmarked > 0 && !confirming) {
      setConfirming(true)
      return
    }
    void navigate('/')
  }

  if (confirming && unmarked > 0) {
    return (
      <div role="alert" className="mt-8 flex flex-col gap-3 rounded-lg border-2 border-destructive p-4">
        <p className="text-lg font-semibold">
          {unmarked === 1 ? 'Falta 1 alumno por marcar.' : `Faltan ${unmarked} alumnos por marcar.`}
        </p>
        <p className="text-muted-foreground">Puedes terminar igual y marcarlos después desde Hoy.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" size="lg" onClick={() => setConfirming(false)}>
            Seguir marcando
          </Button>
          <Button size="lg" disabled={busy} onClick={finish}>
            Terminar igual
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Button size="lg" className="mt-8 w-full" disabled={busy} onClick={finish}>
      {busy ? 'Guardando…' : 'Terminar clase'}
    </Button>
  )
}
