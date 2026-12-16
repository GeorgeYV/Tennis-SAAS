import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { ConfirmButton } from '@/components/common/ConfirmButton'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadError } from '@/components/sessions/LoadError'
import { studentSectionPath } from '@/components/students/studentSections'
import { Card, CardContent } from '@/components/ui/card'
import { toSpanishError } from '@/lib/errorMessage'
import { deleteEvaluation, getEvaluation, updateEvaluation, type Evaluation, type EvaluationInput } from '@/services/evaluations'

import { EvaluationForm } from './EvaluationForm'
import { usePreviousEvaluation } from './usePreviousEvaluation'
import { EvaluationSummary } from './EvaluationSummary'
import { formatEvaluationDate } from './evaluationAreas'

type EvaluationDetailProps = {
  studentId: string
  evaluationId: string
}

// undefined = loading, null = not found.
type Loaded = Evaluation | null | undefined

// A draft opens in the form; a published evaluation is read-only.
export function EvaluationDetail({ studentId, evaluationId }: EvaluationDetailProps) {
  const { membership } = useSession()
  const navigate = useNavigate()
  const academyId = membership?.academy.id ?? ''
  const isOwner = membership?.role === 'owner'
  const [evaluation, setEvaluation] = useState<Loaded>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const location = useLocation()
  // Set when a new evaluation turned out to be already published (see NewEvaluationForm).
  const alreadyPublished = (location.state as { alreadyPublished?: boolean } | null)?.alreadyPublished
  const [notice, setNotice] = useState<string | null>(
    alreadyPublished ? 'Esta evaluación ya se había publicado antes y no se puede editar: los últimos cambios no se guardaron.' : null,
  )
  const [deleting, setDeleting] = useState(false)
  const studentPath = studentSectionPath(studentId, 'progreso')
  const previous = usePreviousEvaluation(academyId, studentId, evaluationId)

  const load = useCallback(
    (isCurrent: () => boolean = () => true) => {
      getEvaluation(academyId, evaluationId)
        .then((row) => {
          // An evaluation of another student is treated as not found.
          if (isCurrent()) setEvaluation(row && row.studentId === studentId ? row : null)
        })
        .catch((err: unknown) => {
          if (isCurrent()) setLoadError(toSpanishError(err))
        })
    },
    [academyId, evaluationId, studentId],
  )

  // Lets a slow save or delete skip navigation if the user already left.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    load(() => !cancelled)
    return () => {
      cancelled = true
    }
  }, [load])

  function retry() {
    setLoadError(null)
    load()
  }

  if (loadError) return <LoadError message={loadError} onRetry={retry} />
  if (evaluation === undefined) return <p className="text-muted-foreground">Cargando evaluación…</p>
  if (evaluation === null) return <p className="rounded-lg border-2 p-4">No encontramos esta evaluación.</p>
  const shownAsPublished = evaluation.isPublished

  async function handleSave(values: EvaluationInput) {
    try {
      await updateEvaluation(academyId, studentId, evaluationId, values)
    } catch (err) {
      // The save may have been stored (e.g. published) even though its answer
      // was lost. If it is now published, show it read-only; if it is still a
      // draft, the form keeps the edits and shows the error for a retry.
      const stored = await getEvaluation(academyId, evaluationId).catch(() => null)
      if (stored?.isPublished && stored.studentId === studentId) {
        setEvaluation(stored)
        // It may have been published by someone else first: say so.
        setNotice('Esta evaluación ya está publicada. Revisa que tenga tus últimos cambios.')
        return
      }
      throw err
    }
    if (mounted.current) navigate(studentPath, { replace: true })
  }

  async function handleDelete() {
    setNotice(null)
    setDeleting(true)
    try {
      await deleteEvaluation(academyId, studentId, evaluationId, shownAsPublished)
      if (mounted.current) navigate(studentPath, { replace: true })
    } catch (err) {
      // Show the current state (e.g. it was published meanwhile) before
      // any new decision.
      const stored = await getEvaluation(academyId, evaluationId).catch(() => undefined)
      // Gone: the delete went through even though its answer was lost.
      if (!mounted.current) return
      if (stored === null) {
        navigate(studentPath, { replace: true })
        return
      }
      if (stored && stored.studentId === studentId && stored.isPublished !== shownAsPublished) {
        setEvaluation(stored)
        setNotice('Esta evaluación cambió mientras la veías: revisa su estado actual antes de eliminarla.')
      } else {
        setNotice(toSpanishError(err))
      }
      setDeleting(false)
    }
  }

  const canDelete = !evaluation.isPublished || isOwner
  const date = formatEvaluationDate(evaluation.evaluatedOn)

  return (
    <>
      <PageHeader
        title={evaluation.isPublished ? `Evaluación del ${date}` : 'Borrador de evaluación'}
        description={evaluation.isPublished ? 'Publicada' : 'Aún no está publicada: puedes seguir editándola.'}
      />
      <Card>
        <CardContent>
          {evaluation.isPublished ? (
            <EvaluationSummary evaluation={evaluation} />
          ) : (
            <EvaluationForm initial={evaluation} previous={previous} onSubmit={handleSave} onCancel={() => navigate(studentPath)} />
          )}
        </CardContent>
      </Card>

      {(canDelete || notice) && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Shown even when deleting is not allowed: it explains a state change. */}
          {notice && (
            <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
              {notice}
            </p>
          )}
          {canDelete && (
            <ConfirmButton
              label={evaluation.isPublished ? 'Eliminar evaluación' : 'Eliminar borrador'}
              confirmLabel="Sí, eliminar"
              disabled={deleting}
              onConfirm={() => void handleDelete()}
            />
          )}
        </div>
      )}
    </>
  )
}
