// Owner settings split in tabs, kept in the URL (?seccion=...) so links from
// other pages (Getting started, occupancy, subscription banner) open the
// right one.
export const SETTINGS_SECTIONS = [
  { id: 'academia', label: 'Academia' },
  { id: 'canchas', label: 'Canchas' },
  { id: 'entrenadores', label: 'Entrenadores' },
  { id: 'suscripcion', label: 'Suscripción' },
  { id: 'cuenta', label: 'Mi cuenta' },
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]['id']

export function toSettingsSection(value: string | null): SettingsSection {
  return SETTINGS_SECTIONS.find((section) => section.id === value)?.id ?? 'academia'
}

export function settingsPath(section: SettingsSection): string {
  return section === 'academia' ? '/ajustes' : `/ajustes?seccion=${section}`
}
