import { useSession } from '@/app/useSession'
import { getLogoUrl } from '@/services/academies'

// Academy logo and name, shown in the top bar (phone) and the side menu (desktop).
export function AcademyBrand() {
  const { membership } = useSession()
  const academy = membership?.academy
  const logoUrl = getLogoUrl(academy?.logoPath ?? null)
  return (
    <div className="flex min-w-0 items-center gap-3">
      {logoUrl && <img src={logoUrl} alt="" className="size-9 shrink-0 rounded-md object-contain" />}
      <span className="truncate text-lg font-bold">{academy?.name ?? 'Tennis SaaS'}</span>
    </div>
  )
}
