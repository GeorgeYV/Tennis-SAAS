import { useLocation, useSearchParams } from 'react-router'

import { useSession } from '@/app/useSession'
import { BrandingForm, type BrandingFormValues } from '@/components/academy/BrandingForm'
import { OpeningHoursForm } from '@/components/academy/OpeningHoursForm'
import { CoachesSection } from '@/components/coaches/CoachesSection'
import { CourtsSection } from '@/components/courts/CourtsSection'
import { PageHeader } from '@/components/layout/PageHeader'
import { AccountCard } from '@/components/settings/AccountCard'
import { SettingsTabs } from '@/components/settings/SettingsTabs'
import { toSettingsSection } from '@/components/settings/settingsSections'
import { SubscriptionCard } from '@/components/subscription/SubscriptionCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getLogoUrl, updateAcademyBranding, uploadAcademyLogo } from '@/services/academies'

export function SettingsPage() {
  const { membership, refreshMembership } = useSession()
  const [searchParams] = useSearchParams()
  const logoFailed =
    (useLocation().state as { logoFailed?: boolean } | null)?.logoFailed === true ||
    searchParams.get('logo') === 'fallido'
  if (!membership) return null
  const { academy, role } = membership

  // Coaches and families only have their account here.
  if (role !== 'owner') {
    return (
      <>
        <PageHeader title="Ajustes" description="Tu cuenta." />
        <AccountCard />
      </>
    )
  }

  const section = logoFailed ? 'academia' : toSettingsSection(searchParams.get('seccion'))

  async function handleSave({ name, primaryColor, logoFile }: BrandingFormValues) {
    await updateAcademyBranding(academy.id, { name, primaryColor })
    if (logoFile) await uploadAcademyLogo(academy, logoFile)
    await refreshMembership()
  }

  return (
    <>
      <PageHeader title="Ajustes" description="Configuración de la academia y tu cuenta." />
      <SettingsTabs current={section} />
      {/* Sibling keys must differ: equal keys can make React render a card twice. */}
      <div className="flex flex-col gap-4">
        {section === 'academia' && (
          <>
            {logoFailed && (
              <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                La academia se creó, pero el logo no se pudo subir. Vuelve a intentarlo aquí.
              </p>
            )}
            <Card key={`branding-${academy.id}`}>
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
            <OpeningHoursForm key={`hours-${academy.id}`} academyId={academy.id} />
          </>
        )}
        {section === 'canchas' && <CourtsSection key={`courts-${academy.id}`} academyId={academy.id} />}
        {section === 'entrenadores' && <CoachesSection key={`coaches-${academy.id}`} academyId={academy.id} />}
        {section === 'suscripcion' && <SubscriptionCard key={`subscription-${academy.id}`} academyId={academy.id} />}
        {section === 'cuenta' && <AccountCard key="account" />}
      </div>
    </>
  )
}
