import { NavLink } from 'react-router'

import { cn } from '@/lib/utils'

const TABS = [
  { to: '/entrenamientos', label: 'Sesiones', end: true },
  { to: '/entrenamientos/ejercicios', label: 'Ejercicios', end: false },
]

// Switches between training sessions and the drill library.
export function TrainingsTabs() {
  return (
    <nav aria-label="Secciones de entrenamientos" className="mb-4 grid grid-cols-2 gap-2 rounded-lg border-2 p-1">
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
