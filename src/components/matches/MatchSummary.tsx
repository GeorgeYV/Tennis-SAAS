import { SURFACE_LABELS } from '@/components/courts/surfaceLabels'
import type { Match } from '@/services/matches'

import { formatMatchDate, formatScore, RESULT_LABELS } from './matchFormat'

// Read-only view of one match.
export function MatchSummary({ match }: { match: Match }) {
  return (
    <dl className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-2xl font-bold">{formatScore(match.sets, match.ending)}</span>
        <ResultBadge result={match.result} />
      </div>
      <Field label="Fecha" value={formatMatchDate(match.playedOn)} />
      <Field label="Torneo" value={match.tournament ?? 'Amistoso'} />
      <Field label="Rival" value={match.opponent} />
      <Field label="Superficie" value={SURFACE_LABELS[match.surface]} />
      {match.toImprove && <Field label="Puntos a mejorar" value={match.toImprove} />}
    </dl>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
      <dd className="text-lg whitespace-pre-line">{value}</dd>
    </div>
  )
}

// Won is filled, lost is outlined: readable without relying on color.
export function ResultBadge({ result }: { result: Match['result'] }) {
  return (
    <span
      className={
        result === 'won'
          ? 'rounded bg-primary px-2 py-1 text-sm font-bold text-primary-foreground'
          : 'rounded border-2 px-2 py-0.5 text-sm font-bold'
      }
    >
      {RESULT_LABELS[result]}
    </span>
  )
}
