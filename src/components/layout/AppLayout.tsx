import { Outlet } from 'react-router'

import { BottomNav } from './BottomNav'

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b-2 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <span className="text-lg font-bold">Tennis SaaS</span>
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
