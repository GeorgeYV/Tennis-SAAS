import type { Group } from '@/services/groups'
import type { Student } from '@/services/students'

import { fullName, normalizeForSearch } from './studentFormat'

// '' = any group, NO_GROUP = students in no active group, else a group id.
export const NO_GROUP = 'none'

export type StudentFilter = {
  query: string
  groupId: string
  level: string
  showInactive: boolean
}

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

// Levels typed in the students' records, without repeats, sorted.
export function distinctLevels(students: Student[]): string[] {
  const levels = new Set(students.map((s) => s.level?.trim()).filter((l): l is string => Boolean(l)))
  return [...levels].sort(collator.compare)
}

export function filterStudents(students: Student[], groups: Group[], filter: StudentFilter): Student[] {
  const needle = normalizeForSearch(filter.query.trim())
  const activeGroups = groups.filter((g) => g.isActive)
  const inGroup = new Set(activeGroups.flatMap((g) => g.studentIds))
  const members = filter.groupId && filter.groupId !== NO_GROUP
    ? new Set(activeGroups.find((g) => g.id === filter.groupId)?.studentIds ?? [])
    : null
  return students.filter((s) => {
    if (!filter.showInactive && !s.isActive) return false
    if (needle && !normalizeForSearch(fullName(s)).includes(needle)) return false
    if (filter.level && s.level?.trim() !== filter.level) return false
    if (filter.groupId === NO_GROUP && inGroup.has(s.id)) return false
    if (members && !members.has(s.id)) return false
    return true
  })
}

// Names of the active groups each student belongs to.
export function groupNamesByStudent(groups: Group[]): Map<string, string[]> {
  const byStudent = new Map<string, string[]>()
  for (const group of groups) {
    if (!group.isActive) continue
    for (const id of group.studentIds) byStudent.set(id, [...(byStudent.get(id) ?? []), group.name])
  }
  return byStudent
}
