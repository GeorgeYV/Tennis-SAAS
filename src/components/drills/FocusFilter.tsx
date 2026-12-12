import { Button } from '@/components/ui/button'
import type { DrillFocus } from '@/services/drills'

import { FOCUS_LABELS, FOCUS_ORDER } from './drillFormat'

type FocusFilterProps = {
  value: DrillFocus | null
  onChange: (value: DrillFocus | null) => void
}

// Large toggle buttons to filter drills by focus ("Todos" clears the filter).
export function FocusFilter({ value, onChange }: FocusFilterProps) {
  return (
    <div role="group" aria-label="Filtrar por enfoque" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      <Button type="button" variant={value === null ? 'default' : 'outline'} aria-pressed={value === null} onClick={() => onChange(null)}>
        Todos
      </Button>
      {FOCUS_ORDER.map((focus) => (
        <Button
          key={focus}
          type="button"
          variant={value === focus ? 'default' : 'outline'}
          aria-pressed={value === focus}
          onClick={() => onChange(focus)}
        >
          {FOCUS_LABELS[focus]}
        </Button>
      ))}
    </div>
  )
}
