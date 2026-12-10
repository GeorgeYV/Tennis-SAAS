import { Outlet } from 'react-router'

import { useSession } from '@/app/useSession'
import { getLogoUrl } from '@/services/academies'

import { BottomNav } from './BottomNav'

export function AppLayout() {
  const { membership } = useSession()
  const academy = membership?.academy
  const logoUrl = getLogoUrl(academy?.logoPath ?? null)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b-2 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          {logoUrl && <img src={logoUrl} alt="" className="size-9 rounded-md object-contain" />}
          <span className="truncate text-lg font-bold">{academy?.name ?? 'Tennis SaaS'}</span>
        </div>
      </header>
      {/* Bottom padding keeps content clear of the fixed bottom nav. */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
