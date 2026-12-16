import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { listStudentGroups, type GroupRef } from '@/services/groups'
import type { Student } from '@/services/students'

import { ageFromBirthDate, fullName } from './studentFormat'

type StudentHeaderProps = {
  academyId: string
  student: Student
}

// Name, then level · age and the student's groups, so the coach knows who
// this is without opening the record.
export function StudentHeader({ academyId, student }: StudentHeaderProps) {
  const [groups, setGroups] = useState<GroupRef[]>([])

  useEffect(() => {
    let cancelled = false
    listStudentGroups(academyId, student.id)
      .then((rows) => {
        if (!cancelled) setGroups(rows)
      })
      // The groups are extra context: if they fail to load, the header shows without them.
      .catch(() => {
        if (!cancelled) setGroups([])
      })
    return () => {
      cancelled = true
    }
  }, [academyId, student.id])

  const age = ageFromBirthDate(student.birthDate)
  const details = [student.level, age !== null ? `${age} años` : null, student.isActive ? null : 'Alumno de baja'].filter(Boolean)

  return (
    <div className="mb-4 flex flex-col gap-2">
      <h1 className="text-2xl font-bold">{fullName(student)}</h1>
      {details.length > 0 && <p className="text-lg text-muted-foreground">{details.join(' · ')}</p>}
      {groups.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Grupos del alumno">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                to={`/alumnos/grupos/${group.id}`}
                className="inline-flex min-h-10 items-center rounded-full border-2 px-4 font-semibold hover:bg-accent"
              >
                {group.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
