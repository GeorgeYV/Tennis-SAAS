import { CalendarCheck, ClipboardList, Settings, Users, type LucideIcon } from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Hoy', icon: CalendarCheck },
  { to: '/alumnos', label: 'Alumnos', icon: Users },
  { to: '/entrenamientos', label: 'Entrenamientos', icon: ClipboardList },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]
