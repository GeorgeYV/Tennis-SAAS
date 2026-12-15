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
}

// Day × hour table. The number is how many courts have a class in that hour;
// the darker the cell, the more court time is used.
export function OccupancyGrid({ hours, grid, totalCourts }: OccupancyGridProps) {
  return (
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
              return (
                <td
                  key={col}
                  className="h-8 rounded-sm border font-semibold"
                  style={{
                    backgroundColor: `color-mix(in oklab, var(--primary) ${percent}%, transparent)`,
                    color: percent > 50 ? 'var(--primary-foreground)' : undefined,
                  }}
                >
                  {cell.busyCourts > 0 ? cell.busyCourts : ''}
                  <span className="sr-only">
                    {` ${DAY_NAMES[col]} ${hourLabel(start)}: ${cell.busyCourts} de ${totalCourts} canchas`}
                  </span>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
