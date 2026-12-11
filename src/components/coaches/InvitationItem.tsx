import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { formatInvitationCode, type Invitation } from '@/services/coaches'

import { ConfirmButton } from '@/components/common/ConfirmButton'

type InvitationItemProps = {
  invitation: Invitation
  busy: boolean
  onRevoke: (invitationId: string) => void
}

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' })

export function InvitationItem({ invitation, busy, onRevoke }: InvitationItemProps) {
  const [copied, setCopied] = useState(false)
  const code = formatInvitationCode(invitation.code)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      // Clipboard can be blocked; the code stays visible to copy by hand.
      setCopied(false)
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border-2 p-4">
      <div>
        <p className="font-mono text-2xl font-bold tracking-wider select-all">{code}</p>
        <p className="text-muted-foreground">Válido hasta el {dateFormat.format(new Date(invitation.expiresAt))}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button onClick={handleCopy} disabled={busy}>
          {copied ? '¡Copiado!' : 'Copiar código'}
        </Button>
        <ConfirmButton
          label="Anular código"
          confirmLabel="Sí, anular"
          disabled={busy}
          onConfirm={() => onRevoke(invitation.id)}
        />
      </div>
    </li>
  )
}
