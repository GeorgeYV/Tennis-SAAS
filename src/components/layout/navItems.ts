import { CalendarCheck, ClipboardList, House, Settings, Users, type LucideIcon } from 'lucide-react'

import type { AcademyRole } from '@/services/academies'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

const staffNavItems: NavItem[] = [
  { to: '/', label: 'Hoy', icon: CalendarCheck },
  { to: '/alumnos', label: 'Alumnos', icon: Users },
  { to: '/entrenamientos', label: 'Entrenamientos', icon: ClipboardList },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

// Family accounts (role "player") only see their own portal.
const familyNavItems: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

export function navItemsFor(role: AcademyRole | undefined): NavItem[] {
  return role === 'player' ? familyNavItems : staffNavItems
}
