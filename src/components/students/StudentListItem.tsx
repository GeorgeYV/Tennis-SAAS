import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import type { Student } from '@/services/students'

import { ageFromBirthDate, fullName, HAND_LABELS } from './studentFormat'

export function StudentListItem({ student, groupNames }: { student: Student; groupNames: string[] }) {
  const age = ageFromBirthDate(student.birthDate)
  const details = [
    student.level,
    age !== null ? `${age} años` : null,
    student.dominantHand ? HAND_LABELS[student.dominantHand] : null,
    student.isActive ? null : 'De baja',
  ].filter(Boolean)

  return (
    <li>
      <Link
        to={`/alumnos/${student.id}`}
        className={`flex min-h-16 items-center gap-3 rounded-lg border-2 p-4 hover:bg-accent ${student.isActive ? '' : 'opacity-60'}`}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{fullName(student)}</p>
          {details.length > 0 && <p className="truncate text-muted-foreground">{details.join(' · ')}</p>}
          {groupNames.length > 0 && <p className="truncate text-muted-foreground">{groupNames.join(', ')}</p>}
        </div>
        <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
