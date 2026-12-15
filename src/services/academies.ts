import { supabase } from '@/lib/supabase'

export type AcademyRole = 'owner' | 'coach' | 'player'

export type Academy = {
  id: string
  name: string
  logoPath: string | null
  primaryColor: string
}

export type Membership = {
  id: string
  role: AcademyRole
  academy: Academy
}

export type BrandingInput = {
  name: string
  primaryColor: string
}

const LOGO_BUCKET = 'academy-logos'

type AcademyRow = {
  id: string
  name: string
  logo_path: string | null
  primary_color: string
}

function toAcademy(row: AcademyRow): Academy {
  return {
    id: row.id,
    name: row.name,
    logoPath: row.logo_path,
    primaryColor: row.primary_color,
  }
}

// Returns the current user's first membership (oldest), or null if they
// don't belong to any academy yet. RLS limits rows to the signed-in user.
export async function getMyMembership(userId: string): Promise<Membership | null> {
  const { data, error } = await supabase
    .from('memberships')
    .select('id, role, academy:academies (id, name, logo_path, primary_color)')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!data || !data.academy) return null

  const academy = (Array.isArray(data.academy) ? data.academy[0] : data.academy) as AcademyRow
  return { id: data.id as string, role: data.role as AcademyRole, academy: toAcademy(academy) }
}

export async function createAcademy(input: BrandingInput): Promise<Academy> {
  const { data, error } = await supabase.rpc('create_academy', {
    p_name: input.name,
    p_primary_color: input.primaryColor,
  })
  if (error) throw error
  return toAcademy(data as AcademyRow)
}

export async function updateAcademyBranding(academyId: string, input: BrandingInput): Promise<void> {
  const { error } = await supabase
    .from('academies')
    .update({ name: input.name, primary_color: input.primaryColor })
    .eq('id', academyId)
  if (error) throw error
}

// Uploads a new logo under "<academyId>/", points the academy at it and
// removes the previous file. Only owners pass the storage RLS policies.
export async function uploadAcademyLogo(academy: Academy, file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const path = `${academy.id}/logo-${Date.now()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from(LOGO_BUCKET)
    .upload(path, file, { contentType: file.type })
  if (uploadError) throw uploadError

  const { error: updateError } = await supabase
    .from('academies')
    .update({ logo_path: path })
    .eq('id', academy.id)
  if (updateError) throw updateError

  if (academy.logoPath) {
    // Best effort: a leftover old file is harmless.
    await supabase.storage.from(LOGO_BUCKET).remove([academy.logoPath])
  }
  return path
}

export type OpeningHours = {
  opensAt: string // HH:MM
  closesAt: string // HH:MM
}

// Postgres returns "07:00:00"; the app works with "07:00".
export async function getOpeningHours(academyId: string): Promise<OpeningHours> {
  const { data, error } = await supabase.from('academies').select('opens_at, closes_at').eq('id', academyId).single()
  if (error) throw error
  const row = data as { opens_at: string; closes_at: string }
  return { opensAt: row.opens_at.slice(0, 5), closesAt: row.closes_at.slice(0, 5) }
}

// Owner only (RLS). The database checks closing is after opening.
export async function updateOpeningHours(academyId: string, hours: OpeningHours): Promise<void> {
  const { data, error } = await supabase
    .from('academies')
    .update({ opens_at: hours.opensAt, closes_at: hours.closesAt })
    .eq('id', academyId)
    .select('id')
  if (error) throw error
  // RLS hides rows the user may not change: no row means nothing was saved.
  if (data.length === 0) throw new Error('Opening hours not saved')
}

export function getLogoUrl(logoPath: string | null): string | null {
  if (!logoPath) return null
  return supabase.storage.from(LOGO_BUCKET).getPublicUrl(logoPath).data.publicUrl
}
