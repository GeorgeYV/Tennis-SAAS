import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { StudentFamilySection } from '@/components/family/StudentFamilySection'
import { StudentEvaluations } from '@/components/evaluations/StudentEvaluations'
import { PageHeader } from '@/components/layout/PageHeader'
import { StudentMatches } from '@/components/matches/StudentMatches'
import { StudentNotes } from '@/components/notes/StudentNotes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { StudentVideos } from '@/components/videos/StudentVideos'
import { toSpanishError } from '@/lib/errorMessage'
import { getStudent, setStudentActive, updateStudent, type Student, type StudentInput } from '@/services/students'

import { StudentDetails } from './StudentDetails'
import { StudentForm } from './StudentForm'
import { StudentSectionTabs } from './StudentSectionTabs'
import { toStudentSection } from './studentSections'
import { fullName } from './studentFormat'

// undefined = loading, null = not found.
type Loaded = Student | null | undefined

export function StudentDetail({ studentId }: { studentId: string }) {
  const { membership } = useSession()
  const academyId = membership?.academy.id ?? ''
  const isOwner = membership?.role === 'owner'
  const [searchParams] = useSearchParams()
  const section = toStudentSection(searchParams.get('seccion'))
  const [student, setStudent] = useState<Loaded>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadError, setReloadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  // Only the newest request may update the screen.
  const requestId = useRef(0)

  // Reloads after a change. If the student is already on screen, a failure
  // is shown inline so the page (and any message about the change) stays.
  const load = useCallback(async () => {
    const id = ++requestId.current
    try {
      const row = await getStudent(academyId, studentId)
      if (id !== requestId.current) return
      setStudent(row)
      setLoadError(null)
      setReloadError(null)
    } catch (err) {
      if (id !== requestId.current) return
      if (student) setReloadError(toSpanishError(err))
      else setLoadError(toSpanishError(err))
    }
  }, [academyId, studentId, student])

  useEffect(() => {
    let cancelled = false
    const id = ++requestId.current
    const isCurrent = () => !cancelled && id === requestId.current
    getStudent(academyId, studentId)
      .then((row) => {
        if (isCurrent()) setStudent(row)
      })
      .catch((err: unknown) => {
        if (isCurrent()) setLoadError(toSpanishError(err))
      })
    return () => {
      cancelled = true
    }
  }, [academyId, studentId])

  if (loadError) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
        <p className="font-semibold text-destructive">{loadError}</p>
        <Button variant="outline" onClick={() => void load()}>
          Reintentar
        </Button>
      </div>
    )
  }
  if (student === undefined) return <p className="text-muted-foreground">Cargando alumno…</p>
  if (student === null) return <p className="rounded-lg border-2 p-4">No encontramos este alumno.</p>

  async function handleSave(values: StudentInput) {
    // Reload even if the save fails: the server may have stored it anyway.
    try {
      await updateStudent(academyId, studentId, values)
      setEditing(false)
    } finally {
      await load()
    }
  }

  async function handleToggleActive(isActive: boolean) {
    setActionError(null)
    setBusy(true)
    try {
      await setStudentActive(academyId, studentId, isActive)
    } catch (err) {
      setActionError(toSpanishError(err))
    }
    await load()
    setBusy(false)
  }

  return (
    <>
      <PageHeader title={fullName(student)} description={student.isActive ? undefined : 'Alumno de baja'} />
      {reloadError && (
        <div role="alert" className="mb-4 flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
          <p className="font-semibold text-destructive">No se pudieron recargar los datos. {reloadError}</p>
          <Button variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      )}
      {!editing && <StudentSectionTabs studentId={studentId} current={section} />}
      {section === 'ficha' && (
        <Card>
          <CardContent className="flex flex-col gap-5">
            {editing ? (
              <StudentForm initial={student} submitLabel="Guardar cambios" onSubmit={handleSave} onCancel={() => setEditing(false)} />
            ) : (
              <>
                <StudentDetails student={student} />
                <Button size="lg" onClick={() => setEditing(true)} disabled={busy}>
                  Editar datos
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sections keep their own top margin when stacked elsewhere; not under the tabs. */}
      <div className="[&>section]:mt-0">
        {section === 'progreso' && <StudentEvaluations academyId={academyId} studentId={studentId} canCreate={student.isActive} />}
        {section === 'partidos' && (
          <StudentMatches academyId={academyId} studentId={studentId} canCreate={student.isActive} basePath={`/alumnos/${studentId}`} />
        )}
        {section === 'videos' && <StudentVideos academyId={academyId} studentId={studentId} canCreate={student.isActive} />}
        {section === 'notas' && <StudentNotes academyId={academyId} studentId={studentId} canWrite={student.isActive} />}
        {section === 'familia' && <StudentFamilySection academyId={academyId} studentId={studentId} canInvite={student.isActive} />}
      </div>

      {isOwner && section === 'ficha' && !editing && (
        <div className="mt-8 flex flex-col gap-3">
          {actionError && (
            <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
              {actionError}
            </p>
          )}
          {student.isActive ? (
            <ConfirmButton
              label="Dar de baja"
              confirmLabel="Sí, dar de baja"
              disabled={busy}
              onConfirm={() => void handleToggleActive(false)}
            />
          ) : (
            <Button variant="outline" disabled={busy} onClick={() => void handleToggleActive(true)}>
              Reactivar alumno
            </Button>
          )}
          <p className="text-sm text-muted-foreground">
            Un alumno de baja no se borra: se conserva su historial y puedes reactivarlo.
          </p>
        </div>
      )}
    </>
  )
}
