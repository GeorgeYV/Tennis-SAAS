-- Module 1: courts.
-- Each academy manages its own courts. All members can read them (coaches and
-- players will see them in schedules); only owners can create or edit them.
-- Courts are deactivated instead of deleted so past sessions keep their court.

create type public.court_surface as enum ('clay', 'hard', 'grass');

create table public.courts (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  surface public.court_surface not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  -- Lets later tables reference (academy_id, id) so a row can never point
  -- at a court from another academy.
  unique (academy_id, id)
);

-- No two courts with the same name (ignoring case) in one academy.
create unique index courts_academy_name_idx on public.courts (academy_id, lower(btrim(name)));

alter table public.courts enable row level security;

create policy "Members can read their academy courts"
  on public.courts for select
  to authenticated
  using (public.is_academy_member(academy_id));

create policy "Owners can create courts"
  on public.courts for insert
  to authenticated
  with check (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));

create policy "Owners can update courts"
  on public.courts for update
  to authenticated
  using (public.has_academy_role(academy_id, array['owner']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));

-- Explicit privileges (this Supabase project does not grant them by default).
-- Clients may only set these columns; academy_id cannot be changed after insert.
revoke all on public.courts from anon, authenticated;
grant select on public.courts to authenticated;
grant insert (academy_id, name, surface) on public.courts to authenticated;
grant update (name, surface, is_active) on public.courts to authenticated;
