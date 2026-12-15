import { ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { listMyStudents, type MyStudent } from '@/services/family'
import { listMyFeedNews } from '@/services/familyFeed'

import { AddStudentCodeForm } from './AddStudentCodeForm'

type HomeData = { students: MyStudent[]; news: Map<string, number> }

// The "new items" counts are a bonus: if they fail, the list still shows.
async function loadHome(): Promise<HomeData> {
  const [students, news] = await Promise.all([listMyStudents(), listMyFeedNews().catch(() => new Map<string, number>())])
  return { students, news }
}

// Home screen for family accounts: the students they follow, and a way to
// link one more (for example a sibling) with a new code.
export function FamilyHome() {
  const [data, setData] = useState<HomeData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Only the newest load may update the screen.
  const latestLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    try {
      const result = await loadHome()
      if (loadId !== latestLoad.current) return
      setData(result)
      setLoadError(null)
    } catch (err) {
      if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
    }
  }, [])

  useEffect(() => {
    const loadId = ++latestLoad.current
    loadHome()
      .then((result) => {
        if (loadId === latestLoad.current) setData(result)
      })
      .catch((err: unknown) => {
        if (loadId === latestLoad.current) setLoadError(toSpanishError(err))
      })
  }, [])

  const students = data?.students ?? null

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
            {students.map((student) => {
              const newCount = data?.news.get(student.id) ?? 0
              return (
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
                      {newCount > 0 && (
                        <p className="mt-1 inline-block rounded-md bg-primary px-2 py-0.5 text-sm font-bold text-primary-foreground">
                          {newCount === 1 ? '1 novedad' : `${newCount} novedades`}
                        </p>
                      )}
                      <p className="font-semibold text-primary">Ver horario, asistencia y progreso</p>
                    </div>
                    <ChevronRight className="size-6 shrink-0" aria-hidden />
                  </Link>
                </li>
              )
            })}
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
