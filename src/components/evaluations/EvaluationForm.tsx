import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSpanishError } from '@/lib/errorMessage'
import { AREA_KEYS, type Evaluation, type EvaluationInput, type Scores } from '@/services/evaluations'

import { AREA_LABELS, SECTIONS, formatEvaluationDate, todayIso } from './evaluationAreas'
import { ScoreButtons } from './ScoreButtons'
import { TagPicker } from './TagPicker'

type EvaluationFormProps = {
  initial?: EvaluationInput
  // Latest published evaluation, shown next to each score as a reference.
  previous?: Evaluation | null
  onSubmit: (values: EvaluationInput) => Promise<void>
  onCancel: () => void
}

const EMPTY_SCORES = Object.fromEntries(AREA_KEYS.map((key) => [key, null])) as Scores

export function EvaluationForm({ initial, previous, onSubmit, onCancel }: EvaluationFormProps) {
  const [evaluatedOn, setEvaluatedOn] = useState(initial?.evaluatedOn ?? todayIso())
  const [scores, setScores] = useState<Scores>(initial?.scores ?? EMPTY_SCORES)
  const [tags, setTags] = useState<string[]>(initial?.tags ?? [])
  const [strength, setStrength] = useState(initial?.strength ?? '')
  const [nextGoal, setNextGoal] = useState(initial?.nextGoal ?? '')
  const [confirmingPublish, setConfirmingPublish] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function save(isPublished: boolean) {
    setError(null)
    setConfirmingPublish(false)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(evaluatedOn)) return setError('Elige la fecha de la evaluación.')
    if (AREA_KEYS.every((key) => scores[key] === null)) return setError('Puntúa al menos un aspecto del 1 al 5.')
    setSubmitting(true)
    try {
      await onSubmit({
        evaluatedOn,
        scores,
        tags,
        strength: strength.trim() === '' ? null : strength.trim(),
        nextGoal: nextGoal.trim() === '' ? null : nextGoal.trim(),
        isPublished,
      })
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void save(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="evaluation-date">Fecha</Label>
          <Input id="evaluation-date" type="date" value={evaluatedOn} onChange={(e) => setEvaluatedOn(e.target.value)} />
        </div>

        <p className="text-sm text-muted-foreground">
          1 = necesita mucho trabajo · 5 = excelente. Toca de nuevo un número para quitarlo.
          {previous && ` «Anterior» es la nota del ${formatEvaluationDate(previous.evaluatedOn)}.`}
        </p>

        {SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-5">
            <h2 className="text-xl font-bold">{section.title}</h2>
            {section.areas.map((area) => (
              <div key={area} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold">{AREA_LABELS[area]}</span>
                  {previous && (
                    <span className="text-sm text-muted-foreground">
                      Anterior: <strong className="text-foreground">{previous.scores[area] ?? '—'}</strong>
                    </span>
                  )}
                </div>
                <ScoreButtons
                  label={AREA_LABELS[area]}
                  value={scores[area]}
                  onChange={(value) => setScores((prev) => ({ ...prev, [area]: value }))}
                />
                <TagPicker area={area} selected={tags} onChange={setTags} />
              </div>
            ))}
          </section>
        ))}

        <div className="flex flex-col gap-2">
          <Label htmlFor="evaluation-strength">Mayor fortaleza hoy (opcional)</Label>
          <Textarea id="evaluation-strength" value={strength} onChange={(e) => setStrength(e.target.value)} maxLength={300} rows={2} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="evaluation-goal">Objetivo próximo mes (opcional)</Label>
          <Textarea id="evaluation-goal" value={nextGoal} onChange={(e) => setNextGoal(e.target.value)} maxLength={300} rows={2} />
        </div>
      </fieldset>

      {/* Stays above the bottom menu while scrolling, so it can be published from anywhere. */}
      <div className="sticky bottom-[calc(4.125rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex flex-col gap-3 border-t-2 bg-background px-4 py-3 lg:bottom-0">
        {error && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {error}
          </p>
        )}

        {confirmingPublish ? (
          <div className="flex flex-col gap-2 rounded-md border-2 p-3">
            <p className="font-semibold">Una evaluación publicada ya no se puede editar. ¿Publicarla?</p>
            <div className="flex gap-2">
              <Button type="button" size="lg" className="flex-1" disabled={submitting} onClick={() => void save(true)}>
                Sí, publicar
              </Button>
              <Button type="button" size="lg" variant="outline" disabled={submitting} onClick={() => setConfirmingPublish(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button type="submit" size="lg" variant="outline" disabled={submitting}>
              {submitting ? 'Guardando…' : 'Guardar borrador'}
            </Button>
            <Button type="button" size="lg" disabled={submitting} onClick={() => setConfirmingPublish(true)}>
              Publicar
            </Button>
          </div>
        )}
      </div>
      <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
        Cancelar
      </Button>
    </form>
  )
}
