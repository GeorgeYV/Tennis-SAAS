-- Module 4, PR 17: families record matches.
-- Family accounts (role "player") linked to a student:
--   * see every match of that student (recorded by staff or by the family),
--   * add matches for that student while the student is active,
--   * edit and delete only the matches their own account recorded.
-- Owners and coaches keep editing the matches the staff recorded, and may
-- delete (but not edit) the ones a family recorded.
-- Re-runnable: it can be executed again without errors.

-- New matches only for active students. Families cannot read the students
-- table, so the check moves to a SECURITY DEFINER helper (same rule as before:
-- app users only; admins in the SQL editor are not blocked).
create or replace function public.is_active_student(p_academy_id uuid, p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.academy_id = p_academy_id and s.id = p_student_id and s.is_active
  )
  -- Only answers about students the caller can already see.
  and (
    public.has_academy_role(p_academy_id, array['owner', 'coach']::public.academy_role[])
    or public.is_family_of_student(p_academy_id, p_student_id)
  );
$$;

revoke all on function public.is_active_student(uuid, uuid) from public, anon;
grant execute on function public.is_active_student(uuid, uuid) to authenticated;

create or replace function public.matches_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not public.is_active_student(new.academy_id, new.student_id) then
    raise exception 'Student is not active' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Set by the database on insert: true when a linked family account adds it.
alter table public.matches add column if not exists recorded_by_family boolean not null default false;

create or replace function public.matches_set_recorded_by_family()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.recorded_by_family := public.is_family_of_student(new.academy_id, new.student_id);
  else
    -- Never changes after the match is recorded.
    new.recorded_by_family := old.recorded_by_family;
  end if;
  return new;
end;
$$;

drop trigger if exists matches_set_recorded_by_family on public.matches;
create trigger matches_set_recorded_by_family
  before insert or update on public.matches
  for each row execute function public.matches_set_recorded_by_family();

-- ---------------------------------------------------------------------------
-- Staff: editing is limited to staff-recorded matches; deleting a
-- family-recorded match is allowed to any owner or coach.
-- ---------------------------------------------------------------------------
drop policy if exists "Staff edit matches" on public.matches;
create policy "Staff edit matches" on public.matches for update to authenticated
  using (
    not recorded_by_family
    and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  )
  with check (
    not recorded_by_family
    and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  );

drop policy if exists "Authors and owners delete matches" on public.matches;
create policy "Authors and owners delete matches" on public.matches for delete to authenticated
  using (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (
      (created_by = auth.uid() or recorded_by_family)
      and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
    )
  );

-- ---------------------------------------------------------------------------
-- Families.
-- ---------------------------------------------------------------------------
drop policy if exists "Families read matches" on public.matches;
create policy "Families read matches" on public.matches for select to authenticated
  using (public.is_family_of_student(academy_id, student_id));

drop policy if exists "Families add matches" on public.matches;
create policy "Families add matches" on public.matches for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.is_family_of_student(academy_id, student_id)
  );

drop policy if exists "Families edit own matches" on public.matches;
create policy "Families edit own matches" on public.matches for update to authenticated
  using (
    recorded_by_family
    and created_by = auth.uid()
    and public.is_family_of_student(academy_id, student_id)
  )
  with check (
    recorded_by_family
    and created_by = auth.uid()
    and public.is_family_of_student(academy_id, student_id)
  );

drop policy if exists "Families delete own matches" on public.matches;
create policy "Families delete own matches" on public.matches for delete to authenticated
  using (
    recorded_by_family
    and created_by = auth.uid()
    and public.is_family_of_student(academy_id, student_id)
  );

-- Privileges are unchanged: insert and update keep their column lists, so
-- neither created_by nor recorded_by_family can be sent by the app.
