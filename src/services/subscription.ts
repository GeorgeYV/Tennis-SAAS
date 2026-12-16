import { supabase } from '@/lib/supabase'

export type SubscriptionState = 'trial' | 'active' | 'grace' | 'expired'

export type Subscription = {
  state: SubscriptionState
  trialEndsAt: string
  paidUntil: string | null
  // End of trial or paid period; grace runs 7 more days after it.
  endsAt: string
  graceEndsAt: string
  activeStudents: number
}

export type SubscriptionPlan = {
  id: string
  name: string
  // Highest number of active students covered; null = no limit.
  maxStudents: number | null
  monthlyPricePen: number
}

type SubscriptionRow = {
  state: SubscriptionState
  trial_ends_at: string
  paid_until: string | null
  ends_at: string
  grace_ends_at: string
  active_students: number
}

// Staff only (RLS): families and other academies get null.
export async function getSubscription(academyId: string): Promise<Subscription | null> {
  const { data, error } = await supabase.rpc('get_subscription', { p_academy_id: academyId })
  if (error) throw error
  const row = (data as SubscriptionRow[] | null)?.[0]
  if (!row) return null
  return {
    state: row.state,
    trialEndsAt: row.trial_ends_at,
    paidUntil: row.paid_until,
    endsAt: row.ends_at,
    graceEndsAt: row.grace_ends_at,
    activeStudents: row.active_students,
  }
}

export async function listPlans(): Promise<SubscriptionPlan[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('id, name, max_students, monthly_price_pen')
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    maxStudents: row.max_students as number | null,
    monthlyPricePen: Number(row.monthly_price_pen),
  }))
}

// The cheapest plan that covers the number of active students.
export function planForStudents(plans: SubscriptionPlan[], activeStudents: number): SubscriptionPlan | null {
  return plans.find((plan) => plan.maxStudents === null || activeStudents <= plan.maxStudents) ?? null
}
