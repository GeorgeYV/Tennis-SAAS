import type { AreaKey } from '@/services/evaluations'

import { AREA_LABELS, AREA_TAGS, tagKey } from './evaluationAreas'

type TagPickerProps = {
  area: AreaKey
  selected: string[]
  onChange: (tags: string[]) => void
}

// Quick "needs improvement" tags for one stroke, toggled with a tap.
export function TagPicker({ area, selected, onChange }: TagPickerProps) {
  const tags = AREA_TAGS[area]
  if (!tags) return null
  return (
    <div role="group" aria-label={`A mejorar en ${AREA_LABELS[area]}`} className="flex flex-wrap gap-2">
      {Object.entries(tags).map(([tag, label]) => {
        const key = tagKey(area, tag)
        const on = selected.includes(key)
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((t) => t !== key) : [...selected, key])}
            className={`min-h-10 rounded-full border-2 px-3 text-sm font-semibold ${
              on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
