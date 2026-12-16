import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { cn } from '@/lib/utils'
import { listPlans, planForStudents, type Subscription, type SubscriptionPlan } from '@/services/subscription'

import { PAYMENT_CONTACT, PAYMENT_STEPS } from './paymentInfo'
import { daysUntil, formatDay, formatPrice } from './subscriptionFormat'
import { useSubscription } from './useSubscription'

function statusText(subscription: Subscription): string {
  switch (subscription.state) {
    case 'trial': {
      const days = daysUntil(subscription.endsAt)
      return `Prueba gratis hasta el ${formatDay(subscription.endsAt)} (${days === 1 ? 'queda 1 día' : `quedan ${days} días`}).`
    }
    case 'active':
      return `Activa hasta el ${formatDay(subscription.endsAt)}.`
    case 'grace':
      return `Venció el ${formatDay(subscription.endsAt)}. Renueva antes del ${formatDay(subscription.graceEndsAt)} para seguir creando alumnos y sesiones.`
    case 'expired':
      return 'Vencida. No se pueden crear alumnos ni sesiones nuevas hasta renovar. Todo lo demás sigue funcionando.'
  }
}

// Owner-only card in Settings: status, price tiers and how to pay.
// Render with a key per academy so switching academy starts clean.
export function SubscriptionCard({ academyId }: { academyId: string }) {
  const { subscription, error } = useSubscription(academyId)
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [plansError, setPlansError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    listPlans()
      .then((result) => {
        if (!cancelled) setPlans(result)
      })
      .catch((err: unknown) => {
        if (!cancelled) setPlansError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(academyId)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const currentPlan = subscription ? planForStudents(plans, subscription.activeStudents) : null
  const warning = subscription?.state === 'grace' || subscription?.state === 'expired'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Suscripción</CardTitle>
        <CardDescription>El precio mensual depende de cuántos alumnos activos tiene la academia.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {(error || plansError) && (
          <p role="alert" className="font-semibold text-destructive">
            {error ?? plansError}
          </p>
        )}
        {subscription === undefined && !error && <p>Cargando…</p>}
        {subscription === null && <p>No encontramos la suscripción de la academia. Escríbenos para revisarla.</p>}
        {subscription && (
          <div
            className={cn(
              'rounded-md border-2 p-3',
              warning ? 'border-destructive font-semibold text-destructive' : 'border-border',
            )}
          >
            <p>{statusText(subscription)}</p>
            <p className="mt-1 font-normal text-foreground">
              Alumnos activos: <span className="font-semibold">{subscription.activeStudents}</span>
              {currentPlan && (
                <>
                  {' '}
                  · Tu plan: <span className="font-semibold">{currentPlan.name}</span>,{' '}
                  {formatPrice(currentPlan.monthlyPricePen)} al mes.
                </>
              )}
            </p>
          </div>
        )}

        {plans.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Planes">
            {plans.map((plan) => {
              const isCurrent = plan.id === currentPlan?.id
              return (
                <li
                  key={plan.id}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-md border-2 px-3 py-2',
                    isCurrent && 'border-primary',
                  )}
                >
                  <span className={cn(isCurrent && 'font-semibold')}>
                    {plan.name}
                    {isCurrent && <span className="sr-only"> (tu plan)</span>}
                  </span>
                  <span className="font-semibold whitespace-nowrap">{formatPrice(plan.monthlyPricePen)} / mes</span>
                </li>
              )
            })}
          </ul>
        )}

        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Cómo pagar</h3>
          <ol className="list-decimal pl-5">
            {PAYMENT_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {PAYMENT_CONTACT && (
            <p>
              <span className="font-semibold">Contacto:</span> {PAYMENT_CONTACT}
            </p>
          )}
          <p className="text-sm">Código de tu academia:</p>
          <code className="rounded-md bg-muted px-2 py-1 text-sm break-all">{academyId}</code>
          <Button variant="outline" onClick={() => void copyCode()}>
            {copied ? 'Código copiado' : 'Copiar código'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
