import { Button } from '@/components/ui/button'

import { SCORE_LABELS } from './evaluationAreas'

type ScoreButtonsProps = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
}

// Five large buttons for a 1-5 rating. Tapping the chosen value again clears it.
export function ScoreButtons({ label, value, onChange }: ScoreButtonsProps) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-5 gap-2">
      {[1, 2, 3, 4, 5].map((score) => (
        <Button
          key={score}
          type="button"
          size="lg"
          variant={value === score ? 'default' : 'outline'}
          aria-pressed={value === score}
          aria-label={`${score}: ${SCORE_LABELS[score]}`}
          className="px-0 text-lg font-bold"
          onClick={() => onChange(value === score ? null : score)}
        >
          {score}
        </Button>
      ))}
    </div>
  )
}
