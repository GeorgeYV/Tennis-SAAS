import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { BrandingForm, type BrandingFormValues } from '@/components/academy/BrandingForm'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createAcademy, uploadAcademyLogo } from '@/services/academies'
import { signOut } from '@/services/auth'

export function CreateAcademyPage() {
  const { refreshMembership } = useSession()
  const navigate = useNavigate()

  async function handleCreate({ name, primaryColor, logoFile }: BrandingFormValues) {
    const academy = await createAcademy({ name, primaryColor })
    if (logoFile) await uploadAcademyLogo(academy, logoFile)
    await refreshMembership()
    navigate('/', { replace: true })
  }

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Crear nueva academia</CardTitle>
          <CardDescription>Serás el director (owner) de esta academia. Podrás cambiar estos datos en Ajustes.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <BrandingForm submitLabel="Crear academia" onSubmit={handleCreate} />
          <Button variant="ghost" onClick={() => signOut()}>
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
