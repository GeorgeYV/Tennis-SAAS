import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import type { DraftBlock } from './planDraft'

type BlockEditorProps = {
  block: DraftBlock
  index: number
  isFirst: boolean
  isLast: boolean
  onChange: (changes: Partial<DraftBlock>) => void
  onMove: (offset: -1 | 1) => void
  onRemove: () => void
}

// One time block of the plan: name, minutes and move/remove buttons. The
// objective is folded to one line until tapped, to keep long plans short.
export function BlockEditor({ block, index, isFirst, isLast, onChange, onMove, onRemove }: BlockEditorProps) {
  const id = `block-${block.key}`
  const [objectiveOpen, setObjectiveOpen] = useState(false)
  const objective = block.objective.trim()
  return (
    <li className="flex flex-col gap-3 rounded-lg border-2 p-3">
      <div className="flex items-center gap-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          {block.drillId ? (
            <p className="truncate text-lg font-bold">{block.title}</p>
          ) : (
            <>
              <Label htmlFor={`${id}-title`} className="sr-only">
                Nombre del bloque {index + 1}
              </Label>
              <Input
                id={`${id}-title`}
                value={block.title}
                onChange={(e) => onChange({ title: e.target.value })}
                maxLength={80}
                placeholder="Ej. Calentamiento"
              />
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={`${id}-minutes`} className="sr-only">
            Minutos del bloque {index + 1}
          </Label>
          <Input
            className="w-20"
            id={`${id}-minutes`}
            type="number"
            inputMode="numeric"
            min={1}
            max={180}
            value={block.minutes}
            onChange={(e) => onChange({ minutes: e.target.value })}
          />
          <span aria-hidden className="font-semibold">
            min
          </span>
        </div>
        <div className="ml-auto flex gap-2">
          <Button type="button" size="icon" variant="outline" disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Subir bloque ${index + 1}`}>
            <ArrowUp aria-hidden />
          </Button>
          <Button type="button" size="icon" variant="outline" disabled={isLast} onClick={() => onMove(1)} aria-label={`Bajar bloque ${index + 1}`}>
            <ArrowDown aria-hidden />
          </Button>
          <Button type="button" size="icon" variant="outline" onClick={onRemove} aria-label={`Quitar bloque ${index + 1}`}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={objectiveOpen}
        aria-controls={`${id}-objective`}
        onClick={() => setObjectiveOpen((open) => !open)}
        className="flex min-h-11 items-center gap-2 rounded-md text-left text-sm font-semibold hover:bg-accent"
      >
        {objectiveOpen ? <ChevronUp className="size-5 shrink-0" aria-hidden /> : <ChevronDown className="size-5 shrink-0" aria-hidden />}
        {objective ? (
          <span className="min-w-0 truncate">
            Objetivo: <span className="font-normal">{objective}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">Añadir objetivo (opcional)</span>
        )}
      </button>
      {objectiveOpen && (
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-objective`} className="sr-only">
            Objetivo del bloque {index + 1}
          </Label>
          <Textarea
            id={`${id}-objective`}
            value={block.objective}
            onChange={(e) => onChange({ objective: e.target.value })}
            maxLength={500}
            rows={2}
            placeholder="Qué debe lograr el grupo en este bloque"
          />
        </div>
      )}
    </li>
  )
}
