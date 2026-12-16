import { Outlet, useMatches } from 'react-router'

import { useSession } from '@/app/useSession'
import { SubscriptionBanner } from '@/components/subscription/SubscriptionBanner'
import { cn } from '@/lib/utils'

import { AcademyBrand } from './AcademyBrand'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

// Phone: top bar + bottom menu. Large screens: side menu on the left.
export function AppLayout() {
  const { membership } = useSession()
  // Routes with handle { wide: true } (e.g. the session builder) use more
  // width on desktop for their two-column layout.
  const wide = useMatches().some((match) => (match.handle as { wide?: boolean } | undefined)?.wide)

  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b-2 bg-background pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
            <AcademyBrand />
          </div>
        </header>
        {/* Bottom padding keeps content clear of the fixed bottom nav (phones only). */}
        <main className={cn('mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24 lg:px-8 lg:pt-8 lg:pb-10', wide && 'lg:max-w-6xl')}>
          {membership && membership.role !== 'player' && (
            <SubscriptionBanner key={membership.academy.id} academyId={membership.academy.id} role={membership.role} />
          )}
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
