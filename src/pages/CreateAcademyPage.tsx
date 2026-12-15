import { useState } from 'react'

import { BrandingForm } from '@/components/academy/BrandingForm'
import { useCreateAcademy } from '@/components/academy/useCreateAcademy'
import { JoinAcademyForm } from '@/components/coaches/JoinAcademyForm'
import { useJoinAcademy } from '@/components/coaches/useJoinAcademy'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signOut } from '@/services/auth'

type Mode = 'create' | 'join'

// Onboarding for signed-in users without an academy: create one (owner)
// or join one with a code (coach invitation or family code for a student).
export function CreateAcademyPage() {
  const [mode, setMode] = useState<Mode>('create')
  const createAcademy = useCreateAcademy()
  const joinAcademy = useJoinAcademy()
  // Locks the mode switch while either form is saving.
  const [submitting, setSubmitting] = useState(false)

  async function withLock(action: () => Promise<void>) {
    setSubmitting(true)
    try {
      await action()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{mode === 'create' ? 'Crear nueva academia' : 'Unirme a una academia'}</CardTitle>
          <CardDescription>
            {mode === 'create'
              ? 'Serás el director (owner) de esta academia. Podrás cambiar estos datos en Ajustes.'
              : 'Escribe el código que te dio la academia. Sirve para entrenadores y para familias de alumnos.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={mode === 'create' ? 'default' : 'outline'}
              aria-pressed={mode === 'create'}
              disabled={submitting}
              onClick={() => setMode('create')}
            >
              Crear academia
            </Button>
            <Button
              variant={mode === 'join' ? 'default' : 'outline'}
              aria-pressed={mode === 'join'}
              disabled={submitting}
              onClick={() => setMode('join')}
            >
              Tengo un código
            </Button>
          </div>
          {mode === 'create' ? (
            <BrandingForm submitLabel="Crear academia" onSubmit={(values) => withLock(() => createAcademy(values))} />
          ) : (
            <JoinAcademyForm onSubmit={(values) => withLock(() => joinAcademy(values))} />
          )}
          <Button variant="ghost" onClick={() => signOut()}>
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
