import { formatSessionDate } from '@/components/sessions/sessionFormat'
import { cn } from '@/lib/utils'
import type { AttendanceStatus } from '@/services/attendance'
import type { MyAttendanceMark } from '@/services/familyPortal'

const STATUS: Record<AttendanceStatus, { label: string; className: string }> = {
  present: { label: 'Presente', className: 'border-green-700 bg-green-700 text-white' },
  absent: { label: 'Ausente', className: 'border-destructive bg-destructive text-white' },
  excused: { label: 'Justificado', className: 'border-amber-600 bg-amber-600 text-white' },
}

// Latest attendance marks of one student, newest first, with a summary.
function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

export function MyStudentAttendance({ marks }: { marks: MyAttendanceMark[] }) {
  const count = (status: AttendanceStatus) => marks.filter((mark) => mark.status === status).length

  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">Asistencia</h2>
      {marks.length === 0 ? (
        <p className="rounded-lg border-2 p-4 text-muted-foreground">Todavía no hay asistencia registrada.</p>
      ) : (
        <>
          <p className="font-semibold">
            {marks.length === 1 ? 'Última clase' : `Últimas ${marks.length} clases`}:{' '}
            {plural(count('present'), 'presente', 'presentes')}, {plural(count('absent'), 'ausente', 'ausentes')},{' '}
            {plural(count('excused'), 'justificado', 'justificados')}
          </p>
          <ul className="flex flex-col gap-2">
            {marks.map((mark) => (
              <li
                key={mark.sessionId}
                className="flex items-center justify-between gap-3 rounded-lg border-2 p-3"
              >
                <div>
                  <p className="font-semibold">{formatSessionDate(mark.sessionDate)}</p>
                  <p className="text-muted-foreground">
                    {mark.startTime} · {mark.groupName}
                  </p>
                </div>
                <span className={cn('shrink-0 rounded-md border-2 px-3 py-1 font-bold', STATUS[mark.status].className)}>
                  {STATUS[mark.status].label}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
