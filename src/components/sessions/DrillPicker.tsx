import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'

import { FOCUS_LABELS, minutesLabel } from '@/components/drills/drillFormat'
import { FocusFilter } from '@/components/drills/FocusFilter'
import { normalizeForSearch } from '@/components/students/studentFormat'
import { Input } from '@/components/ui/input'
import type { Drill, DrillFocus } from '@/services/drills'

type DrillPickerProps = {
  drills: Drill[]
  onAdd: (drill: Drill) => void
}

// Drill library with search and focus filter; each card adds a block.
export function DrillPicker({ drills, onAdd }: DrillPickerProps) {
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<DrillFocus | null>(null)

  const visible = useMemo(() => {
    const needle = normalizeForSearch(query.trim())
    return drills.filter(
      (d) => d.isActive && (focus === null || d.focus === focus) && (!needle || normalizeForSearch(d.name).includes(needle)),
    )
  }, [drills, query, focus])

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar ejercicio"
        aria-label="Buscar ejercicio para añadir"
      />
      <FocusFilter value={focus} onChange={setFocus} />
      {visible.length === 0 && (
        <p className="text-muted-foreground">
          {drills.some((d) => d.isActive) ? 'Ningún ejercicio coincide.' : 'La biblioteca está vacía. Crea ejercicios en la pestaña Ejercicios.'}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {visible.map((drill) => (
          <li key={drill.id}>
            <button
              type="button"
              onClick={() => onAdd(drill)}
              className="flex min-h-16 w-full items-center gap-3 rounded-lg border-2 p-3 text-left hover:bg-accent"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{drill.name}</p>
                <p className="truncate text-muted-foreground">
                  {FOCUS_LABELS[drill.focus]} · {minutesLabel(drill.durationMinutes)}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1 font-semibold text-primary">
                <Plus aria-hidden className="size-5" /> Añadir
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
