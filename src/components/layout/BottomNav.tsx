import { NavLink } from 'react-router'

import { useSession } from '@/app/useSession'
import { cn } from '@/lib/utils'
import { navItemsFor } from './navItems'

// Literal class names so Tailwind generates them.
const GRID_COLUMNS: Record<number, string> = { 2: 'grid-cols-2', 4: 'grid-cols-4', 5: 'grid-cols-5' }

export function BottomNav() {
  const { membership } = useSession()
  const navItems = navItemsFor(membership?.role)
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className={cn('mx-auto grid max-w-3xl', GRID_COLUMNS[navItems.length] ?? 'grid-cols-4')}>
        {navItems.map(({ to, label, shortLabel, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs font-semibold',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="size-7" strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                  <span>{navItems.length > 4 && shortLabel ? shortLabel : label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
