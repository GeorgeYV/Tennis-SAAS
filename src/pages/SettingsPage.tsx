import { useLocation, useSearchParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { BrandingForm, type BrandingFormValues } from '@/components/academy/BrandingForm'
import { OpeningHoursForm } from '@/components/academy/OpeningHoursForm'
import { CoachesSection } from '@/components/coaches/CoachesSection'
import { CourtsSection } from '@/components/courts/CourtsSection'
import { PageHeader } from '@/components/layout/PageHeader'
import { SubscriptionCard } from '@/components/subscription/SubscriptionCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getLogoUrl, updateAcademyBranding, uploadAcademyLogo } from '@/services/academies'
import { signOut } from '@/services/auth'

const ROLE_LABELS = { owner: 'Director', coach: 'Entrenador', player: 'Alumno / Padre' } as const

export function SettingsPage() {
  const { session, membership, refreshMembership } = useSession()
  const [searchParams] = useSearchParams()
  const logoFailed =
    (useLocation().state as { logoFailed?: boolean } | null)?.logoFailed === true ||
    searchParams.get('logo') === 'fallido'
  if (!membership) return null
  const { academy, role } = membership

  async function handleSave({ name, primaryColor, logoFile }: BrandingFormValues) {
    await updateAcademyBranding(academy.id, { name, primaryColor })
    if (logoFile) await uploadAcademyLogo(academy, logoFile)
    await refreshMembership()
  }

  return (
    <>
      <PageHeader title="Ajustes" description="Configuración de la academia y tu cuenta." />
      <div className="flex flex-col gap-4">
        {logoFailed && (
          <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
            La academia se creó, pero el logo no se pudo subir. Vuelve a intentarlo aquí.
          </p>
        )}
        {role === 'owner' && (
          <Card>
            <CardHeader>
              <CardTitle>Marca de la academia</CardTitle>
            </CardHeader>
            <CardContent>
              <BrandingForm
                key={academy.id}
                initialName={academy.name}
                initialColor={academy.primaryColor}
                currentLogoUrl={getLogoUrl(academy.logoPath)}
                submitLabel="Guardar cambios"
                successMessage="Cambios guardados."
                onSubmit={handleSave}
              />
            </CardContent>
          </Card>
        )}

        {/* Sibling keys must differ: equal keys can make React render a card twice. */}
        {role === 'owner' && <OpeningHoursForm key={`hours-${academy.id}`} academyId={academy.id} />}

        {role === 'owner' && <CourtsSection key={`courts-${academy.id}`} academyId={academy.id} />}

        {role === 'owner' && <CoachesSection key={`coaches-${academy.id}`} academyId={academy.id} />}

        {role === 'owner' && <SubscriptionCard key={`subscription-${academy.id}`} academyId={academy.id} />}

        <Card>
          <CardHeader>
            <CardTitle>Tu cuenta</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p>
              <span className="font-semibold">Correo:</span> {session?.user.email}
            </p>
            <p>
              <span className="font-semibold">Rol:</span> {ROLE_LABELS[role]} en {academy.name}
            </p>
            <Button variant="outline" onClick={() => signOut()}>
              Cerrar sesión
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
