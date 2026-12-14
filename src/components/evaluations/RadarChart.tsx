import { AREA_KEYS, type Scores } from '@/services/evaluations'

import { AREA_LABELS, AREA_SHORT_LABELS } from './evaluationAreas'

type RadarChartProps = {
  current: Scores
  previous: Scores | null
}

const WIDTH = 400
const HEIGHT = 320
const CX = WIDTH / 2
const CY = HEIGHT / 2
const RADIUS = 110
const LABEL_RADIUS = RADIUS + 20

// Point for a value (0-5) on the axis of the area at position i.
function point(i: number, value: number, radius = RADIUS): [number, number] {
  const angle = (Math.PI * 2 * i) / AREA_KEYS.length - Math.PI / 2
  const r = (radius * value) / 5
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)]
}

// Areas without a score sit at the center.
function polygon(scores: Scores): string {
  return AREA_KEYS.map((key, i) => point(i, scores[key] ?? 0).join(',')).join(' ')
}

// Spider chart of the current evaluation, with the previous one as a dashed
// outline. The scores are also listed as text next to the chart.
export function RadarChart({ current, previous }: RadarChartProps) {
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-4 text-sm">
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-1 w-6 rounded bg-primary" /> Actual
        </span>
        {previous && (
          <span className="flex items-center gap-2">
            <span aria-hidden className="inline-block w-6 border-t-2 border-dashed border-muted-foreground" /> Anterior
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full max-w-md" role="img" aria-label="Gráfico de telaraña de la evaluación">
        {/* Grid: one ring per score level and one spoke per area. */}
        {[1, 2, 3, 4, 5].map((level) => (
          <polygon
            key={level}
            points={AREA_KEYS.map((_, i) => point(i, level).join(',')).join(' ')}
            fill="none"
            className="stroke-border"
            strokeWidth={1}
          />
        ))}
        {AREA_KEYS.map((key, i) => {
          const [x, y] = point(i, 5)
          return <line key={key} x1={CX} y1={CY} x2={x} y2={y} className="stroke-border" strokeWidth={1} />
        })}

        {previous && (
          <polygon points={polygon(previous)} fill="none" className="stroke-muted-foreground" strokeWidth={2} strokeDasharray="6 4" />
        )}
        <polygon points={polygon(current)} className="fill-primary/20 stroke-primary" strokeWidth={2} strokeLinejoin="round" />
        {AREA_KEYS.map((key, i) => {
          const value = current[key]
          if (value === null) return null
          const [x, y] = point(i, value)
          const before = previous?.[key]
          return (
            <circle key={key} cx={x} cy={y} r={5} className="fill-primary stroke-background" strokeWidth={2}>
              <title>{`${AREA_LABELS[key]}: ${value}${before ? ` (antes ${before})` : ''}`}</title>
            </circle>
          )
        })}

        {AREA_KEYS.map((key, i) => {
          const [x, y] = point(i, 5, LABEL_RADIUS)
          const anchor = Math.abs(x - CX) < 8 ? 'middle' : x > CX ? 'start' : 'end'
          return (
            <text key={key} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className="fill-foreground text-[13px] font-semibold">
              {AREA_SHORT_LABELS[key]}
            </text>
          )
        })}
      </svg>
    </figure>
  )
}
