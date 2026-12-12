-- Module 2: drill library.
-- Each academy keeps its own drills, tagged with one focus and an estimated
-- duration. Owners and coaches create and edit them. Drills are archived
-- (is_active = false), never deleted, so sessions that used them keep
-- their history. Only owners archive or restore a drill.

create type public.drill_focus as enum ('technical', 'tactical', 'physical', 'mental');

create table public.drills (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  focus public.drill_focus not null,
  duration_minutes smallint not null check (duration_minutes between 1 and 180),
  -- Objective and how to run the drill.
  description text check (description is null or char_length(description) <= 2000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  -- Target for composite foreign keys (session blocks in a later migration).
  unique (academy_id, id)
);

-- Archived drills free their name.
create unique index drills_academy_name_idx on public.drills (academy_id, lower(btrim(name))) where is_active;

-- Only owners may archive or restore a drill. RLS cannot compare old and new
-- values, so a trigger enforces it. Applies to app users only; admins in the
-- SQL editor are not blocked.
create function public.drills_guard_is_active()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active is distinct from old.is_active
     and current_user = 'authenticated'
     and not public.has_academy_role(old.academy_id, array['owner']::public.academy_role[]) then
    raise exception 'Only owners can change drill status' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger drills_guard_is_active
  before update on public.drills
  for each row execute function public.drills_guard_is_active();

-- RLS: owners and coaches of the academy read and manage its drills.
alter table public.drills enable row level security;

create policy "Staff read drills" on public.drills for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create drills" on public.drills for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff update drills" on public.drills for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

-- Explicit privileges (this Supabase project does not grant them by default).
-- academy_id never changes after insert; there is no delete.
-- The client may send its own id so a retried create cannot make a duplicate.
revoke all on public.drills from anon, authenticated;
grant select on public.drills to authenticated;
grant insert (id, academy_id, name, focus, duration_minutes, description) on public.drills to authenticated;
grant update (name, focus, duration_minutes, description, is_active) on public.drills to authenticated;
