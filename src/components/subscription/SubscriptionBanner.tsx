import { TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'

import type { AcademyRole } from '@/services/academies'
import type { Subscription } from '@/services/subscription'

import { daysUntil, formatDay } from './subscriptionFormat'
import { useSubscription } from './useSubscription'

// Days before the end of the trial when the owner starts seeing a reminder.
const TRIAL_REMINDER_DAYS = 7

function bannerText(subscription: Subscription, role: AcademyRole): string | null {
  const renew = role === 'owner' ? 'Renueva desde Ajustes.' : 'Avisa al director de la academia.'
  switch (subscription.state) {
    case 'trial': {
      if (role !== 'owner') return null
      const days = daysUntil(subscription.endsAt)
      if (days > TRIAL_REMINDER_DAYS) return null
      return `Tu prueba gratis termina el ${formatDay(subscription.endsAt)}. Mira los planes en Ajustes.`
    }
    case 'active':
      return null
    case 'grace':
      return `La suscripción venció. Desde el ${formatDay(subscription.graceEndsAt)} no se podrán crear alumnos ni sesiones nuevas. ${renew}`
    case 'expired':
      return `La suscripción venció: no se pueden crear alumnos ni sesiones nuevas. ${renew}`
  }
}

// Notice at the top of every staff page when the subscription needs attention.
export function SubscriptionBanner({ academyId, role }: { academyId: string; role: AcademyRole }) {
  const { subscription } = useSubscription(academyId, role !== 'player')
  if (!subscription) return null
  const text = bannerText(subscription, role)
  if (!text) return null

  return (
    <div role="status" className="mb-4 flex items-start gap-2 rounded-md border-2 border-destructive p-3 font-semibold">
      <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
      <p>
        {text}
        {role === 'owner' && (
          <>
            {' '}
            <Link to="/ajustes?seccion=suscripcion" className="underline">
              Ir a Ajustes
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
