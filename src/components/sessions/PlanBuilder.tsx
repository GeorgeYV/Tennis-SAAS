import { Plus } from 'lucide-react'
import { useState } from 'react'

import { LeaveConfirmDialog } from '@/components/layout/LeaveConfirmDialog'
import { Button } from '@/components/ui/button'
import { toSpanishError } from '@/lib/errorMessage'
import { useLeaveGuard } from '@/lib/useLeaveGuard'
import { cn } from '@/lib/utils'
import type { Drill } from '@/services/drills'
import { saveSessionBlocks, type SessionBlock, type TrainingSession } from '@/services/sessions'

import { BlockEditor } from './BlockEditor'
import { DrillPicker } from './DrillPicker'
import { draftMinutes, fromDraft, moveBlock, sameBlocks, toDraft, type DraftBlock } from './planDraft'
import { minutesBetween } from './sessionFormat'

const MAX_BLOCKS = 50

type PlanBuilderProps = {
  session: TrainingSession
  drills: Drill[]
  onSaved: (blocks: SessionBlock[]) => void
}

// Two columns on wide screens: drill library on the left, the class
// timeline on the right. On phones the timeline comes first.
export function PlanBuilder({ session, drills, onSaved }: PlanBuilderProps) {
  const [draft, setDraft] = useState<DraftBlock[]>(() => toDraft(session.blocks))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // After a failed save we cannot know what the database holds, so saving
  // stays available even if the draft matches the last confirmed plan.
  const [uncertain, setUncertain] = useState(false)

  const length = minutesBetween(session.startTime, session.endTime)
  const planned = draftMinutes(draft)
  const unsaved = uncertain || !sameBlocks(draft, session.blocks)
  const leaveBlocker = useLeaveGuard(unsaved)

  function addBlock(block: Omit<DraftBlock, 'key'>, message: string) {
    if (draft.length >= MAX_BLOCKS) {
      setError(`Una sesión admite hasta ${MAX_BLOCKS} bloques.`)
      return
    }
    setError(null)
    setDraft((prev) => [...prev, { key: crypto.randomUUID(), ...block }])
    setNotice(message)
  }

  function addDrill(drill: Drill) {
    addBlock(
      { drillId: drill.id, title: drill.name, minutes: String(drill.durationMinutes), objective: '' },
      `Añadido: ${drill.name}`,
    )
  }

  function update(index: number, changes: Partial<DraftBlock>) {
    setDraft((prev) => prev.map((b, i) => (i === index ? { ...b, ...changes } : b)))
  }

  async function handleSave() {
    setError(null)
    setNotice(null)
    const blocks = fromDraft(draft)
    if (typeof blocks === 'string') {
      setError(blocks)
      return
    }
    setSaving(true)
    try {
      await saveSessionBlocks(session.id, blocks)
      setUncertain(false)
      onSaved(blocks)
      setNotice('Plan guardado.')
    } catch (err) {
      setUncertain(true)
      setError(toSpanishError(err))
    } finally {
      setSaving(false)
    }
  }

  const over = planned - length
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
      <LeaveConfirmDialog
        blocker={leaveBlocker}
        title="¿Salir sin guardar el plan?"
        message="Tienes cambios en el plan de la clase que aún no guardaste. Si sales, se perderán."
      />
      <section aria-labelledby="plan-title" className="flex flex-col gap-3 lg:order-2">
        <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 lg:top-4 flex flex-col gap-1 rounded-lg border-2 bg-background p-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="plan-title" className="text-xl font-bold">
              Plan de la clase
            </h2>
            <p className={cn('text-2xl font-bold tabular-nums', over > 0 && 'text-destructive')} aria-live="polite">
              {planned} / {length} min
            </p>
          </div>
          <p className={cn('text-sm', over > 0 ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
            {over > 0 ? `Te pasas ${over} min.` : over < 0 ? `Quedan ${-over} min libres.` : 'Duración exacta.'}
          </p>
        </div>

        {draft.length === 0 && (
          <p className="rounded-lg border-2 border-dashed p-4 text-muted-foreground">
            Añade ejercicios de la biblioteca o un bloque libre.
          </p>
        )}
        <ol className="flex flex-col gap-3">
          {draft.map((block, index) => (
            <BlockEditor
              key={block.key}
              block={block}
              index={index}
              isFirst={index === 0}
              isLast={index === draft.length - 1}
              onChange={(changes) => update(index, changes)}
              onMove={(offset) => setDraft((prev) => moveBlock(prev, index, offset))}
              onRemove={() => setDraft((prev) => prev.filter((_, i) => i !== index))}
            />
          ))}
        </ol>

        <Button
          type="button"
          variant="outline"
          onClick={() => addBlock({ drillId: null, title: '', minutes: '10', objective: '' }, 'Bloque libre añadido.')}
        >
          <Plus aria-hidden /> Bloque libre
        </Button>

        {error && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            {error}
          </p>
        )}
        {notice && !error && (
          <p role="status" className="font-semibold">
            {notice}
          </p>
        )}
        <Button size="lg" onClick={() => void handleSave()} disabled={saving || !unsaved}>
          {saving ? 'Guardando…' : unsaved ? 'Guardar plan' : 'Plan guardado'}
        </Button>
        {unsaved && !saving && <p className="text-sm text-muted-foreground">Tienes cambios sin guardar.</p>}
      </section>

      {/* On desktop the library stays in view (with its own scroll) while the plan grows. */}
      <section
        aria-labelledby="library-title"
        className="flex flex-col gap-3 lg:sticky lg:top-4 lg:order-1 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:pr-1"
      >
        <h2 id="library-title" className="text-xl font-bold">
          Añadir ejercicio
        </h2>
        <DrillPicker drills={drills} onAdd={addDrill} />
      </section>
    </div>
  )
}
