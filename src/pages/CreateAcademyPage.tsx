import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { BrandingForm, type BrandingFormValues } from '@/components/academy/BrandingForm'
import { JoinAcademyForm, type JoinAcademyValues } from '@/components/coaches/JoinAcademyForm'
import { MembershipCheckError } from '@/components/coaches/membershipCheckError'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createAcademy, uploadAcademyLogo } from '@/services/academies'
import { signOut } from '@/services/auth'
import { acceptInvitation } from '@/services/coaches'

type Mode = 'create' | 'join'

// Onboarding for signed-in users without an academy: create one (owner)
// or join one with an invitation code (coach).
export function CreateAcademyPage() {
  const { refreshMembership } = useSession()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('create')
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

  async function handleCreate({ name, primaryColor, logoFile }: BrandingFormValues) {
    const academy = await createAcademy({ name, primaryColor })
    let logoFailed = false
    if (logoFile) {
      // The academy already exists: a logo failure must not block onboarding
      // (retrying here would create a second academy).
      try {
        await uploadAcademyLogo(academy, logoFile)
      } catch (err) {
        console.error('Logo upload failed', err)
        logoFailed = true
      }
    }
    await refreshMembership()
    navigate(logoFailed ? '/ajustes' : '/', { replace: true, state: { logoFailed } })
  }

  async function handleJoin({ code, displayName }: JoinAcademyValues) {
    try {
      await acceptInvitation(code, displayName)
    } catch (err) {
      // The server may have saved the join even if the answer was lost.
      // Reload the membership: if it exists, the route guard moves the user
      // into the app. If even that fails, ask for a page reload instead of
      // letting them retry a code that may already be used.
      try {
        await refreshMembership()
      } catch {
        throw new MembershipCheckError()
      }
      throw err
    }
    // The code is now used: never send the user back to the form. If the
    // refresh fails, a full reload loads the new membership instead.
    try {
      await refreshMembership()
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Could not refresh membership after joining', err)
      window.location.assign('/')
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
              : 'Escribe el código que te dio el director de la academia.'}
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
            <BrandingForm submitLabel="Crear academia" onSubmit={(values) => withLock(() => handleCreate(values))} />
          ) : (
            <JoinAcademyForm onSubmit={(values) => withLock(() => handleJoin(values))} />
          )}
          <Button variant="ghost" onClick={() => signOut()}>
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
