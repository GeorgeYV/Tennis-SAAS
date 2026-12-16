-- Module 5 / PR 20: subscription without real payments.
-- * subscription_plans: price tiers by active students (example prices, edit freely).
-- * academy_subscriptions: one row per academy with its trial end and paid-until date.
--   New academies get a 30-day trial. After the end date there are 7 days of
--   grace; after that, staff cannot create new students or training sessions.
-- * activate_subscription(): the platform admin (you, in the SQL Editor)
--   extends an academy after receiving a payment. Clients cannot call it.

-- ---------------------------------------------------------------------------
-- Plans (shared by every academy; not tenant data).
-- ---------------------------------------------------------------------------
create table public.subscription_plans (
  id text primary key check (id ~ '^[a-z0-9_]{1,30}$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  -- Highest number of active students the plan covers; null = no limit.
  max_students integer check (max_students is null or max_students > 0),
  monthly_price_usd numeric(10, 2) not null check (monthly_price_usd >= 0),
  sort_order smallint not null default 0
);

-- Example prices in US dollars (Ecuador). Change them with UPDATE in the SQL Editor.
insert into public.subscription_plans (id, name, max_students, monthly_price_usd, sort_order) values
  ('up_to_30', 'Hasta 30 alumnos', 30, 29, 1),
  ('up_to_80', 'De 31 a 80 alumnos', 80, 49, 2),
  ('up_to_150', 'De 81 a 150 alumnos', 150, 79, 3),
  ('unlimited', 'Más de 150 alumnos', null, 119, 4);

alter table public.subscription_plans enable row level security;

create policy "Signed-in users read plans"
  on public.subscription_plans for select
  to authenticated
  using (true);

revoke all on public.subscription_plans from anon, authenticated;
grant select on public.subscription_plans to authenticated;

-- ---------------------------------------------------------------------------
-- One subscription row per academy.
-- ---------------------------------------------------------------------------
create table public.academy_subscriptions (
  academy_id uuid primary key references public.academies (id) on delete cascade,
  trial_ends_at timestamptz not null,
  -- Set by activate_subscription() when the academy pays.
  paid_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.academy_subscriptions enable row level security;

-- Owners and coaches see their academy's subscription (coaches need it to
-- understand why creating is blocked). Families do not.
create policy "Staff read their academy subscription"
  on public.academy_subscriptions for select
  to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

-- Read only for clients: no insert, update or delete grants.
revoke all on public.academy_subscriptions from anon, authenticated;
grant select on public.academy_subscriptions to authenticated;

-- New academies start a 30-day trial. SECURITY DEFINER because clients have
-- no insert grant on academy_subscriptions.
create function public.academies_start_trial()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.academy_subscriptions (academy_id, trial_ends_at)
  values (new.id, now() + interval '30 days')
  on conflict (academy_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.academies_start_trial() from public, anon, authenticated;

create trigger academies_start_trial
  after insert on public.academies
  for each row execute function public.academies_start_trial();

-- Existing academies also get a 30-day trial from today.
insert into public.academy_subscriptions (academy_id, trial_ends_at)
select id, now() + interval '30 days' from public.academies
on conflict (academy_id) do nothing;

-- ---------------------------------------------------------------------------
-- State: 'trial' | 'active' | 'grace' | 'expired'.
-- Access ends at the later of trial_ends_at and paid_until, plus 7 days of grace.
-- ---------------------------------------------------------------------------
create or replace function public.subscription_state(p_academy_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  -- App users only learn the state of an academy where they are staff
  -- (others get null). Admins in the SQL Editor have no auth.uid().
  select case
    when s.academy_id is null then 'expired'
    when now() < greatest(s.trial_ends_at, coalesce(s.paid_until, s.trial_ends_at)) then
      case when s.paid_until is not null and s.paid_until > now() then 'active' else 'trial' end
    when now() < greatest(s.trial_ends_at, coalesce(s.paid_until, s.trial_ends_at)) + interval '7 days' then 'grace'
    else 'expired'
  end
  from (select 1) as one
  left join public.academy_subscriptions s on s.academy_id = p_academy_id
  where auth.uid() is null
    or public.has_academy_role(p_academy_id, array['owner', 'coach']::public.academy_role[]);
$$;

revoke execute on function public.subscription_state(uuid) from public, anon;
grant execute on function public.subscription_state(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Block new students and new training sessions once expired. Applies to app
-- users only (role "authenticated"); admins in the SQL Editor are not blocked.
-- Existing data stays readable and editable; families are not affected.
-- ---------------------------------------------------------------------------
create or replace function public.require_active_subscription()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_exists boolean;
begin
  if current_user = 'authenticated' and public.subscription_state(new.academy_id) = 'expired' then
    -- A retry of a save that already went through must still reach the
    -- primary-key conflict, so the app can recover the existing row.
    execute format('select exists (select 1 from %I.%I where id = $1)', tg_table_schema, tg_table_name)
      into v_exists
      using new.id;
    if not v_exists then
      raise exception 'Subscription expired' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger students_require_active_subscription
  before insert on public.students
  for each row execute function public.require_active_subscription();

create trigger training_sessions_require_active_subscription
  before insert on public.training_sessions
  for each row execute function public.require_active_subscription();

-- ---------------------------------------------------------------------------
-- What Settings shows. SECURITY INVOKER: reads go through the caller's RLS,
-- so only the academy's staff get a row.
-- ---------------------------------------------------------------------------
create function public.get_subscription(p_academy_id uuid)
returns table (
  state text,
  trial_ends_at timestamptz,
  paid_until timestamptz,
  ends_at timestamptz,
  grace_ends_at timestamptz,
  active_students integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    public.subscription_state(s.academy_id),
    s.trial_ends_at,
    s.paid_until,
    greatest(s.trial_ends_at, coalesce(s.paid_until, s.trial_ends_at)),
    greatest(s.trial_ends_at, coalesce(s.paid_until, s.trial_ends_at)) + interval '7 days',
    (select count(*)::integer from public.students st where st.academy_id = s.academy_id and st.is_active)
  from public.academy_subscriptions s
  where s.academy_id = p_academy_id;
$$;

revoke execute on function public.get_subscription(uuid) from public, anon;
grant execute on function public.get_subscription(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin only: record a payment. Run it in the SQL Editor, e.g.
--   select public.activate_subscription('<academy id>', 1);
-- Adds p_months from today, or from the current end date if it is later.
-- Not executable by app users.
-- ---------------------------------------------------------------------------
create function public.activate_subscription(p_academy_id uuid, p_months integer)
returns timestamptz
language plpgsql
set search_path = ''
as $$
declare
  v_until timestamptz;
begin
  if p_months is null or p_months not between 1 and 24 then
    raise exception 'Months must be between 1 and 24';
  end if;

  update public.academy_subscriptions s
  set paid_until = greatest(now(), s.trial_ends_at, coalesce(s.paid_until, now())) + make_interval(months => p_months),
      updated_at = now()
  where s.academy_id = p_academy_id
  returning s.paid_until into v_until;

  if v_until is null then
    raise exception 'Academy not found';
  end if;
  return v_until;
end;
$$;

revoke execute on function public.activate_subscription(uuid, integer) from public, anon, authenticated;
