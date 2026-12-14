import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'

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

// One time block of the plan: name, minutes, objective and move/remove buttons.
export function BlockEditor({ block, index, isFirst, isLast, onChange, onMove, onRemove }: BlockEditorProps) {
  const id = `block-${block.key}`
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

      <div className="flex items-end gap-2">
        <div className="flex w-28 flex-col gap-1">
          <Label htmlFor={`${id}-minutes`}>Minutos</Label>
          <Input
            id={`${id}-minutes`}
            type="number"
            inputMode="numeric"
            min={1}
            max={180}
            value={block.minutes}
            onChange={(e) => onChange({ minutes: e.target.value })}
          />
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

      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-objective`}>Objetivo (opcional)</Label>
        <Textarea
          id={`${id}-objective`}
          value={block.objective}
          onChange={(e) => onChange({ objective: e.target.value })}
          maxLength={500}
          rows={2}
          placeholder="Qué debe lograr el grupo en este bloque"
        />
      </div>
    </li>
  )
}
