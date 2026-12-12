-- Module 1: students.
-- Student records hold personal data of minors and their guardians, so only
-- staff (owners and coaches) can read or edit them. Players get read access
-- to their own data in a later module. Students are deactivated ("dar de
-- baja"), never deleted, so history (attendance, evaluations) is kept.

create type public.dominant_hand as enum ('right', 'left');

create table public.students (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 60),
  birth_date date check (birth_date is null or birth_date > date '1900-01-01'),
  dominant_hand public.dominant_hand,
  -- Free text because each academy names its categories differently.
  level text check (level is null or char_length(btrim(level)) between 1 and 40),
  guardian_name text check (guardian_name is null or char_length(btrim(guardian_name)) between 1 and 120),
  guardian_phone text check (guardian_phone is null or char_length(btrim(guardian_phone)) between 3 and 30),
  guardian_email text check (
    guardian_email is null
    or (char_length(guardian_email) <= 254 and guardian_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  notes text check (notes is null or char_length(notes) <= 1000),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index students_academy_id_idx on public.students (academy_id);

alter table public.students enable row level security;

create policy "Staff read their academy students"
  on public.students for select
  to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Staff create students"
  on public.students for insert
  to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Staff update students"
  on public.students for update
  to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

-- Only owners may deactivate or reactivate a student. RLS cannot compare old
-- and new values, so a trigger enforces it. It applies to app users only
-- (role "authenticated"); admins in the SQL editor are not blocked.
create function public.students_guard_is_active()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active is distinct from old.is_active
     and current_user = 'authenticated'
     and not public.has_academy_role(old.academy_id, array['owner']::public.academy_role[]) then
    raise exception 'Only owners can change student status' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger students_guard_is_active
  before update on public.students
  for each row execute function public.students_guard_is_active();

-- Explicit privileges (this Supabase project does not grant them by default).
-- academy_id cannot change after insert; there is no delete.
-- The client may send its own id so a retried create cannot make a duplicate.
revoke all on public.students from anon, authenticated;
grant select on public.students to authenticated;
grant insert (
  id, academy_id, first_name, last_name, birth_date, dominant_hand, level,
  guardian_name, guardian_phone, guardian_email, notes
) on public.students to authenticated;
grant update (
  first_name, last_name, birth_date, dominant_hand, level,
  guardian_name, guardian_phone, guardian_email, notes, is_active
) on public.students to authenticated;
