import { NavLink } from 'react-router'

import { useSession } from '@/app/useSession'
import { cn } from '@/lib/utils'
import { navItemsFor } from './navItems'

export function BottomNav() {
  const { membership } = useSession()
  const navItems = navItemsFor(membership?.role)
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className={cn('mx-auto grid max-w-3xl', navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-2')}>
        {navItems.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="size-7" strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
