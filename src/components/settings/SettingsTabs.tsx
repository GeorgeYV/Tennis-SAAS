import { Link } from 'react-router'

import { cn } from '@/lib/utils'

import { SETTINGS_SECTIONS, settingsPath, type SettingsSection } from './settingsSections'

// Large tabs in two rows, so all fit on a phone without scrolling sideways.
export function SettingsTabs({ current }: { current: SettingsSection }) {
  return (
    <nav aria-label="Secciones de ajustes" className="mb-4 grid grid-cols-3 gap-1 rounded-lg border-2 p-1">
      {SETTINGS_SECTIONS.map((section) => {
        const active = section.id === current
        return (
          <Link
            key={section.id}
            to={settingsPath(section.id)}
            replace
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-12 items-center justify-center rounded-md px-1 text-center text-sm font-bold sm:text-base',
              active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
            )}
          >
            {section.label}
          </Link>
        )
      })}
    </nav>
  )
}
