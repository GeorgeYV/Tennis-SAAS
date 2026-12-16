// Tabs of the staff student page, kept in the URL (?seccion=...) so the
// back links of evaluations, matches and videos return to the right tab.
export const STUDENT_SECTIONS = [
  { id: 'ficha', label: 'Ficha' },
  { id: 'progreso', label: 'Progreso' },
  { id: 'partidos', label: 'Partidos' },
  { id: 'videos', label: 'Videos' },
  { id: 'notas', label: 'Notas' },
  { id: 'familia', label: 'Familia' },
] as const

export type StudentSection = (typeof STUDENT_SECTIONS)[number]['id']

export function toStudentSection(value: string | null): StudentSection {
  return STUDENT_SECTIONS.find((section) => section.id === value)?.id ?? 'ficha'
}

export function studentSectionPath(studentId: string, section: StudentSection): string {
  const base = `/alumnos/${studentId}`
  return section === 'ficha' ? base : `${base}?seccion=${section}`
}
