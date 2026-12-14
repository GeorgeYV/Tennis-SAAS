import { useState, type FormEvent } from 'react'

import { SURFACE_LABELS, SURFACES } from '@/components/courts/surfaceLabels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { toSpanishError } from '@/lib/errorMessage'
import type { CourtSurface } from '@/services/courts'
import type { MatchEnding, MatchInput, MatchResult, SetScore } from '@/services/matches'

import { ENDING_LABELS, ENDINGS, RESULT_LABELS, todayIso } from './matchFormat'
import { SetScoresInput, type SetDraft } from './SetScoresInput'

type MatchFormProps = {
  initial?: MatchInput
  submitLabel: string
  onSubmit: (values: MatchInput) => Promise<void>
  onCancel: () => void
}

const MAX_GAMES = 30

function toDrafts(sets: SetScore[] | undefined): SetDraft[] {
  if (!sets || sets.length === 0) return [{ player: '', opponent: '' }, { player: '', opponent: '' }]
  return sets.map((set) => ({ player: String(set.player), opponent: String(set.opponent) }))
}

// Turns the typed sets into numbers. Fully empty rows are skipped; a
// half-filled row or an impossible number is an error message.
function parseSets(drafts: SetDraft[]): SetScore[] | string {
  const filled = drafts.filter((set) => set.player !== '' || set.opponent !== '')
  if (filled.some((set) => set.player === '' || set.opponent === '')) return 'Completa los juegos de ambos jugadores en cada set.'
  const sets = filled.map((set) => ({ player: Number(set.player), opponent: Number(set.opponent) }))
  if (sets.some((set) => set.player > MAX_GAMES || set.opponent > MAX_GAMES)) return `Cada set admite como máximo ${MAX_GAMES} juegos.`
  if (sets.length === 0) return 'Escribe el marcador de al menos un set.'
  return sets
}

export function MatchForm({ initial, submitLabel, onSubmit, onCancel }: MatchFormProps) {
  const [playedOn, setPlayedOn] = useState(initial?.playedOn ?? todayIso())
  const [tournament, setTournament] = useState(initial?.tournament ?? '')
  const [opponent, setOpponent] = useState(initial?.opponent ?? '')
  const [surface, setSurface] = useState<CourtSurface>(initial?.surface ?? 'clay')
  const [result, setResult] = useState<MatchResult | null>(initial?.result ?? null)
  const [ending, setEnding] = useState<MatchEnding>(initial?.ending ?? 'completed')
  const [sets, setSets] = useState<SetDraft[]>(() => toDrafts(initial?.sets))
  const [toImprove, setToImprove] = useState(initial?.toImprove ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(playedOn)) return setError('Elige la fecha del partido.')
    if (opponent.trim() === '') return setError('Escribe el nombre del rival.')
    if (!result) return setError('Indica si ganó o perdió.')
    const parsed = ending === 'walkover' ? [] : parseSets(sets)
    if (typeof parsed === 'string') return setError(parsed)

    setSubmitting(true)
    try {
      await onSubmit({
        playedOn,
        tournament: tournament.trim() === '' ? null : tournament.trim(),
        opponent: opponent.trim(),
        surface,
        result,
        ending,
        sets: parsed,
        toImprove: toImprove.trim() === '' ? null : toImprove.trim(),
      })
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5" noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="match-date">Fecha</Label>
          <Input id="match-date" type="date" value={playedOn} onChange={(e) => setPlayedOn(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="match-tournament">Torneo (opcional)</Label>
          <Input
            id="match-tournament"
            value={tournament}
            onChange={(e) => setTournament(e.target.value)}
            maxLength={120}
            placeholder="Déjalo vacío si fue amistoso"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="match-opponent">Rival</Label>
          <Input id="match-opponent" value={opponent} onChange={(e) => setOpponent(e.target.value)} maxLength={120} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="match-surface">Superficie</Label>
          <NativeSelect id="match-surface" value={surface} onChange={(e) => setSurface(e.target.value as CourtSurface)}>
            {SURFACES.map((value) => (
              <option key={value} value={value}>
                {SURFACE_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-base font-semibold">Resultado</span>
          <div role="group" aria-label="Resultado" className="grid grid-cols-2 gap-2">
            {(['won', 'lost'] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="lg"
                variant={result === value ? 'default' : 'outline'}
                aria-pressed={result === value}
                className="text-lg font-bold"
                onClick={() => setResult(value)}
              >
                {RESULT_LABELS[value]}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-base font-semibold">Cómo terminó</span>
          <div role="group" aria-label="Cómo terminó" className="grid grid-cols-3 gap-2">
            {ENDINGS.map((value) => (
              <Button
                key={value}
                type="button"
                size="lg"
                variant={ending === value ? 'default' : 'outline'}
                aria-pressed={ending === value}
                className="px-1 text-sm font-semibold whitespace-normal"
                onClick={() => setEnding(value)}
              >
                {ENDING_LABELS[value]}
              </Button>
            ))}
          </div>
        </div>

        {ending !== 'walkover' && (
          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold">Marcador</span>
            <SetScoresInput sets={sets} onChange={setSets} />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="match-improve">Puntos a mejorar (opcional)</Label>
          <Textarea id="match-improve" value={toImprove} onChange={(e) => setToImprove(e.target.value)} maxLength={500} rows={3} />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
