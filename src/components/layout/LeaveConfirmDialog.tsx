import { useEffect, useRef } from 'react'
import type { Blocker } from 'react-router'

import { Button } from '@/components/ui/button'

type LeaveConfirmDialogProps = {
  blocker: Blocker
  title: string
  message: string
}

// Asks before leaving a page with unsaved changes. Staying is the default
// and safest choice, so it gets the focus.
export function LeaveConfirmDialog({ blocker, title, message }: LeaveConfirmDialogProps) {
  const stayRef = useRef<HTMLButtonElement>(null)
  const open = blocker.state === 'blocked'

  useEffect(() => {
    if (!open) return
    stayRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') blocker.reset?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, blocker])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        aria-describedby="leave-message"
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border-2 bg-background p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6"
      >
        <h2 id="leave-title" className="text-xl font-bold">
          {title}
        </h2>
        <p id="leave-message" className="text-muted-foreground">
          {message}
        </p>
        <div className="flex flex-col gap-3">
          <Button ref={stayRef} size="lg" onClick={() => blocker.reset?.()}>
            Seguir editando
          </Button>
          <Button size="lg" variant="outline" className="text-destructive" onClick={() => blocker.proceed?.()}>
            Salir sin guardar
          </Button>
        </div>
      </div>
    </div>
  )
}
