import { CircleCheck, Circle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { getSetupProgress, type SetupProgress } from '@/services/setup'

type Step = { done: boolean; title: string; hint: string; to: string; optional?: boolean }

function stepsFor(progress: SetupProgress): Step[] {
  return [
    { done: progress.courts > 0, title: 'Añade tus canchas', hint: 'En Ajustes → Canchas.', to: '/ajustes?seccion=canchas' },
    {
      done: progress.coaches > 0,
      title: 'Invita a tus entrenadores',
      hint: 'En Ajustes → Entrenadores. Si das las clases tú, puedes saltarlo.',
      to: '/ajustes?seccion=entrenadores',
      optional: true,
    },
    { done: progress.students > 0, title: 'Registra a tus alumnos', hint: 'Con los datos del padre o tutor.', to: '/alumnos/nuevo' },
    {
      done: progress.scheduledGroups > 0,
      title: 'Crea un grupo con horario',
      hint: 'Sus clases aparecerán aquí, en Hoy.',
      to: '/alumnos/grupos/nuevo',
    },
  ]
}

// Checklist for a new academy (director only). It disappears once the
// required steps are done; inviting coaches is optional.
export function GettingStarted({ academyId }: { academyId: string }) {
  const [progress, setProgress] = useState<SetupProgress | null>(null)

  useEffect(() => {
    let cancelled = false
    getSetupProgress(academyId)
      .then((result) => {
        if (!cancelled) setProgress(result)
      })
      // It is only a guide: if it fails to load, the page works without it.
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [academyId])

  if (!progress) return null
  const steps = stepsFor(progress)
  if (steps.every((step) => step.done || step.optional)) return null
  const done = steps.filter((step) => step.done).length

  return (
    <Card className="mb-6 border-primary">
      <CardHeader>
        <CardTitle>Primeros pasos</CardTitle>
        <CardDescription>
          {done} de {steps.length} listos. Completa estos pasos para empezar a usar la app en cancha.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-2">
          {steps.map((step) => (
            <li key={step.title}>
              <Link
                to={step.to}
                className={cn('flex min-h-14 items-center gap-3 rounded-md border-2 p-3 hover:bg-accent', step.done && 'bg-muted/60')}
              >
                {step.done ? (
                  <CircleCheck className="size-7 shrink-0 text-primary" aria-label="Hecho" />
                ) : (
                  <Circle className="size-7 shrink-0 text-muted-foreground" aria-label="Pendiente" />
                )}
                <span className="min-w-0">
                  <span className={cn('block font-bold', step.done && 'text-muted-foreground line-through')}>
                    {step.title}
                    {step.optional && !step.done && <span className="font-normal text-muted-foreground"> (opcional)</span>}
                  </span>
                  {!step.done && <span className="block text-sm text-muted-foreground">{step.hint}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
