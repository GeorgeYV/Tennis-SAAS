import { CalendarCheck, ChartColumn, ClipboardList, House, Settings, Users, type LucideIcon } from 'lucide-react'

import type { AcademyRole } from '@/services/academies'

export type NavItem = {
  to: string
  label: string
  // Used when the bar has 5 items and the full label does not fit.
  shortLabel?: string
  icon: LucideIcon
}

const staffNavItems: NavItem[] = [
  { to: '/', label: 'Hoy', icon: CalendarCheck },
  { to: '/alumnos', label: 'Alumnos', icon: Users },
  { to: '/entrenamientos', label: 'Entrenamientos', shortLabel: 'Entrenos', icon: ClipboardList },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

// Owners also get the director dashboard.
const ownerNavItems: NavItem[] = [...staffNavItems.slice(0, 3), { to: '/panel', label: 'Panel', icon: ChartColumn }, staffNavItems[3]]

// Family accounts (role "player") only see their own portal.
const familyNavItems: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

export function navItemsFor(role: AcademyRole | undefined): NavItem[] {
  if (role === 'player') return familyNavItems
  return role === 'owner' ? ownerNavItems : staffNavItems
}
