import { Minus, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// One row per set while editing: the text typed in each box.
export type SetDraft = { player: string; opponent: string }

export const MAX_SETS = 5

type SetScoresInputProps = {
  sets: SetDraft[]
  onChange: (sets: SetDraft[]) => void
}

// Games per set, student on the left and opponent on the right.
export function SetScoresInput({ sets, onChange }: SetScoresInputProps) {
  function update(index: number, side: keyof SetDraft, value: string) {
    // Digits only, at most two (a match tie-break can reach 10 or more).
    const clean = value.replace(/\D/g, '').slice(0, 2)
    onChange(sets.map((set, i) => (i === index ? { ...set, [side]: clean } : set)))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[4rem_1fr_1fr] gap-2 text-sm font-semibold text-muted-foreground">
        <span />
        <span>Alumno</span>
        <span>Rival</span>
      </div>
      {sets.map((set, index) => (
        <div key={index} className="grid grid-cols-[4rem_1fr_1fr] items-center gap-2">
          <span className="font-semibold">Set {index + 1}</span>
          <Input
            inputMode="numeric"
            aria-label={`Set ${index + 1}: juegos del alumno`}
            value={set.player}
            onChange={(e) => update(index, 'player', e.target.value)}
            className="text-center text-lg font-bold"
          />
          <Input
            inputMode="numeric"
            aria-label={`Set ${index + 1}: juegos del rival`}
            value={set.opponent}
            onChange={(e) => update(index, 'opponent', e.target.value)}
            className="text-center text-lg font-bold"
          />
        </div>
      ))}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={sets.length >= MAX_SETS}
          onClick={() => onChange([...sets, { player: '', opponent: '' }])}
        >
          <Plus aria-hidden /> Añadir set
        </Button>
        <Button type="button" variant="outline" className="flex-1" disabled={sets.length <= 1} onClick={() => onChange(sets.slice(0, -1))}>
          <Minus aria-hidden /> Quitar set
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Un super tie-break cuenta como set (por ejemplo 10-8).</p>
    </div>
  )
}
