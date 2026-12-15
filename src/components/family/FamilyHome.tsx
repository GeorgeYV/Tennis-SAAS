import { ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listMyStudents, type MyStudent } from '@/services/family'

import { AddStudentCodeForm } from './AddStudentCodeForm'

// Home screen for family accounts: the students they follow, and a way to
// link one more (for example a sibling) with a new code.
export function FamilyHome() {
  const [students, setStudents] = useState<MyStudent[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    try {
      const result = await listMyStudents()
      if (loadId !== latestLoad.current) return
      setStudents(result)
      setLoadError(null)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [])

  useEffect(() => {
    const loadId = ++latestLoad.current
    listMyStudents()
      .then((result) => {
        if (loadId === latestLoad.current) setStudents(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [])

  return (
    <>
      <PageHeader title="Inicio" description="Aquí verás los horarios y el progreso de tus alumnos." />
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Tus alumnos</h2>
        {loadError && (
          <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
            <p className="font-semibold text-destructive">No se pudo cargar la lista. {loadError}</p>
            <Button variant="outline" onClick={() => void load()}>
              Reintentar
            </Button>
          </div>
        )}
        {students === null && !loadError && <p className="text-muted-foreground">Cargando…</p>}
        {students?.length === 0 && (
          <p className="rounded-lg border-2 p-4 text-muted-foreground">Tu cuenta no está vinculada a ningún alumno.</p>
        )}
        {students && students.length > 0 && (
          <ul className="flex flex-col gap-3">
            {students.map((student) => (
              <li key={student.id}>
                <Link
                  to={`/mi-alumno/${student.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border-2 p-4 hover:bg-muted"
                >
                  <div>
                    <p className="text-lg font-bold">
                      {student.firstName} {student.lastName}
                    </p>
                    {student.level && <p className="text-muted-foreground">Nivel: {student.level}</p>}
                    {!student.isActive && <p className="text-muted-foreground">De baja en la academia</p>}
                    <p className="font-semibold text-primary">Ver horario y asistencia</p>
                  </div>
                  <ChevronRight className="size-6 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 flex flex-col gap-4">
        <h2 className="text-xl font-bold">Agregar otro alumno</h2>
        <p className="text-muted-foreground">
          Si tienes otro hijo o hija en la academia, pide su código y escríbelo aquí.
        </p>
        <AddStudentCodeForm onLinked={() => load()} />
      </section>
    </>
  )
}
