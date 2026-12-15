import { useState } from 'react'

import { contrastTextColor, DEFAULT_BRAND_COLOR, mixWithWhite } from '@/lib/brandColor'

import type { HourCell } from './computeOccupancy'

const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const DAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

function hourLabel(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:00`
}

type OccupancyGridProps = {
  hours: number[]
  grid: HourCell[][]
  totalCourts: number
  brandColor: string
}

// Day × hour table. The number is how many courts have a class in that hour;
// the darker the cell, the more court time is used.
export function OccupancyGrid({ hours, grid, totalCourts, brandColor }: OccupancyGridProps) {
  // A light brand colour (e.g. white) would make every shade look the same,
  // so those academies get the default green for the heatmap.
  const heatColor = contrastTextColor(brandColor) === '#000000' ? DEFAULT_BRAND_COLOR : brandColor
  // Detail of the tapped cell, shown under the table (works with touch and keyboard).
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-2">
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-center text-sm">
        <caption className="sr-only">Canchas ocupadas por día y hora, de {totalCourts}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-12">
              <span className="sr-only">Hora</span>
            </th>
            {DAY_LABELS.map((label, i) => (
              <th key={label} scope="col" className="font-semibold">
                <abbr title={DAY_NAMES[i]} className="no-underline">
                  {label}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map((start, row) => (
            <tr key={start}>
              <th scope="row" className="pr-1 text-right text-xs font-normal text-muted-foreground">
                {hourLabel(start)}
              </th>
              {grid.map((day, col) => {
                const cell = day[row]
                const percent = Math.round(cell.share * 100)
                // Text colour is picked from the actual blended background.
                const background = mixWithWhite(heatColor, cell.share)
                const description = `${DAY_NAMES[col]} ${hourLabel(start)}: ${cell.busyCourts} de ${totalCourts} canchas, ${percent}\u00a0% ocupado`
                return (
                  <td key={col} className="p-0">
                    <button
                      type="button"
                      className="h-8 w-full rounded-sm border font-semibold"
                      style={{
                        backgroundColor: background,
                        color: contrastTextColor(background),
                      }}
                      title={description}
                      aria-pressed={selected === description}
                      onClick={() => setSelected(description)}
                    >
                      {cell.busyCourts > 0 ? cell.busyCourts : ''}
                      <span className="sr-only">{` ${description}`}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-live="polite" className="min-h-6 font-semibold first-letter:uppercase">
        {selected}
      </p>
    </div>
  )
}
