import { AREA_KEYS, type Scores } from '@/services/evaluations'

import { AREA_LABELS } from './evaluationAreas'

type ScoreTableProps = {
  current: Scores
  previous?: Scores | null
}

// Scores as text: the accessible view of the radar chart.
export function ScoreTable({ current, previous }: ScoreTableProps) {
  return (
    <table className="w-full text-left text-base">
      <thead>
        <tr className="border-b-2 text-sm text-muted-foreground">
          <th className="py-2 font-semibold">Aspecto</th>
          <th className="py-2 text-center font-semibold">Actual</th>
          {previous && <th className="py-2 text-center font-semibold">Anterior</th>}
        </tr>
      </thead>
      <tbody>
        {AREA_KEYS.map((key) => (
          <tr key={key} className="border-b">
            <td className="py-2">{AREA_LABELS[key]}</td>
            <td className="py-2 text-center text-lg font-bold">{current[key] ?? '—'}</td>
            {previous && <td className="py-2 text-center text-muted-foreground">{previous[key] ?? '—'}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
