import { Outlet, useMatches } from 'react-router'

import { useSession } from '@/app/useSession'
import { SubscriptionBanner } from '@/components/subscription/SubscriptionBanner'
import { cn } from '@/lib/utils'
import { getLogoUrl } from '@/services/academies'

import { BottomNav } from './BottomNav'

export function AppLayout() {
  const { membership } = useSession()
  const academy = membership?.academy
  const logoUrl = getLogoUrl(academy?.logoPath ?? null)
  // Routes with handle { wide: true } (e.g. the session builder) use more
  // width on desktop for their two-column layout.
  const wide = useMatches().some((match) => (match.handle as { wide?: boolean } | undefined)?.wide)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b-2 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          {logoUrl && <img src={logoUrl} alt="" className="size-9 rounded-md object-contain" />}
          <span className="truncate text-lg font-bold">{academy?.name ?? 'Tennis SaaS'}</span>
        </div>
      </header>
      {/* Bottom padding keeps content clear of the fixed bottom nav. */}
      <main className={cn('mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24', wide && 'lg:max-w-6xl')}>
        {membership && membership.role !== 'player' && (
          <SubscriptionBanner key={academy?.id} academyId={membership.academy.id} role={membership.role} />
        )}
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
