import type { ReactNode } from 'react'

import { AppBrand } from './AppBrand'

// Centered single-column layout for screens outside the app (login, onboarding).
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-start justify-center px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-8 sm:items-center">
      <div className="w-full max-w-md">
        <AppBrand />
        {children}
      </div>
    </div>
  )
}
