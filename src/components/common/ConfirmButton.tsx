import { useState } from 'react'

import { Button } from '@/components/ui/button'

type ConfirmButtonProps = {
  label: string
  confirmLabel: string
  disabled?: boolean
  onConfirm: () => void
}

// Two-step button for destructive actions: first tap asks, second tap acts.
// Avoids browser confirm() dialogs, which are awkward on phones.
export function ConfirmButton({ label, confirmLabel, disabled, onConfirm }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <Button variant="outline" onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </Button>
    )
  }
  return (
    <div className="flex gap-2">
      <Button
        variant="destructive"
        className="flex-1"
        disabled={disabled}
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="outline" onClick={() => setAsking(false)} disabled={disabled}>
        Cancelar
      </Button>
    </div>
  )
}
