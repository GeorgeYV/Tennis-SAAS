import { NavLink } from 'react-router'

import { useSession } from '@/app/useSession'
import { cn } from '@/lib/utils'

import { AcademyBrand } from './AcademyBrand'
import { navItemsFor } from './navItems'

// Desktop menu (large screens only): the same sections as the bottom bar,
// in a fixed column on the left with full labels.
export function SideNav() {
  const { membership } = useSession()
  const navItems = navItemsFor(membership?.role)
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r-2 bg-background px-3 py-5 lg:flex">
      <div className="px-2">
        <AcademyBrand />
      </div>
      <nav aria-label="Navegación principal">
        <ul className="flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-12 items-center gap-3 rounded-md px-3 text-base font-semibold',
                    isActive ? 'bg-accent text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="size-6" strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
