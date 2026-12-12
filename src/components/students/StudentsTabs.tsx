import { NavLink } from 'react-router'

import { cn } from '@/lib/utils'

const TABS = [
  { to: '/alumnos', label: 'Alumnos', end: true },
  { to: '/alumnos/grupos', label: 'Grupos', end: false },
]

// Switches between the student list and the groups inside "Alumnos".
export function StudentsTabs() {
  return (
    <nav aria-label="Secciones de alumnos" className="mb-4 grid grid-cols-2 gap-2 rounded-lg border-2 p-1">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'flex min-h-12 items-center justify-center rounded-md text-base font-bold',
              isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
