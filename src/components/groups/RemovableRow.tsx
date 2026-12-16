import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type RemovableRowProps = {
  children: ReactNode
  removeLabel: string
  question: string
  disabled: boolean
  dimmed?: boolean
  onRemove: () => Promise<void>
}

// A list row with an "X" that asks once before removing, so a stray tap on
// the court does not take a student or a time slot out of a group.
export function RemovableRow({ children, removeLabel, question, disabled, dimmed, onRemove }: RemovableRowProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    try {
      await onRemove()
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <li className={cn('flex flex-col rounded-lg border-2 px-4', confirming && 'border-destructive', dimmed && 'opacity-60')}>
      <div className="flex min-h-14 items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-lg font-semibold">{children}</span>
        {!confirming && (
          <Button variant="ghost" size="icon" aria-label={removeLabel} disabled={disabled} onClick={() => setConfirming(true)}>
            <X aria-hidden />
          </Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-col gap-2 pb-4">
          <p className="font-semibold">{question}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy || disabled} onClick={() => void confirm()}>
              {busy ? 'Quitando…' : 'Quitar'}
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
