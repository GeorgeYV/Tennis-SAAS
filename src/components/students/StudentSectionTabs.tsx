import { Link } from 'react-router'

import { cn } from '@/lib/utils'

import { STUDENT_SECTIONS, studentSectionPath, type StudentSection } from './studentSections'

type StudentSectionTabsProps = {
  studentId: string
  current: StudentSection
}

// Six large tabs in two rows, so all fit on a phone without scrolling sideways.
export function StudentSectionTabs({ studentId, current }: StudentSectionTabsProps) {
  return (
    <nav aria-label="Secciones del alumno" className="mb-4 grid grid-cols-3 gap-1 rounded-lg border-2 p-1">
      {STUDENT_SECTIONS.map((section) => {
        const active = section.id === current
        return (
          <Link
            key={section.id}
            to={studentSectionPath(studentId, section.id)}
            replace
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-12 items-center justify-center rounded-md text-base font-bold',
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
