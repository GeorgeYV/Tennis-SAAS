-- Module 1: training groups and their weekly schedules.
-- A group has an optional coach and court, weekly time slots and students.
-- Composite foreign keys (academy_id, id) guarantee that a group only links
-- to a coach, court and students of its own academy.
-- Groups are archived (is_active = false), never deleted, so history is kept.
-- Schedules and group members can be removed.

-- Targets for the composite foreign keys below.
alter table public.students add constraint students_academy_id_id_key unique (academy_id, id);
alter table public.memberships add constraint memberships_academy_id_id_key unique (academy_id, id);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  coach_membership_id uuid,
  court_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (academy_id, id),
  -- Removing a coach from the academy leaves the group without a coach.
  foreign key (academy_id, coach_membership_id)
    references public.memberships (academy_id, id) on delete set null (coach_membership_id),
  foreign key (academy_id, court_id) references public.courts (academy_id, id)
);

-- Archived groups free their name, so a new season can reuse it.
create unique index groups_academy_name_idx on public.groups (academy_id, lower(btrim(name))) where is_active;

create table public.group_schedules (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null,
  group_id uuid not null,
  weekday smallint not null check (weekday between 1 and 7), -- 1 = Monday (ISO)
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  unique (group_id, weekday, start_time),
  foreign key (academy_id, group_id) references public.groups (academy_id, id) on delete cascade
);

create index group_schedules_academy_id_idx on public.group_schedules (academy_id);

create table public.group_students (
  academy_id uuid not null,
  group_id uuid not null,
  student_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (group_id, student_id),
  foreign key (academy_id, group_id) references public.groups (academy_id, id) on delete cascade,
  foreign key (academy_id, student_id) references public.students (academy_id, id) on delete cascade
);

create index group_students_academy_id_idx on public.group_students (academy_id);
create index group_students_student_id_idx on public.group_students (student_id);

-- ---------------------------------------------------------------------------
-- The coach of a group must be an owner or coach of the academy (not a
-- player). Foreign keys cannot check the role, so a trigger does.
-- ---------------------------------------------------------------------------
create function public.groups_check_coach()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.coach_membership_id is not null and not exists (
    select 1 from public.memberships m
    where m.id = new.coach_membership_id
      and m.academy_id = new.academy_id
      and m.role in ('owner', 'coach')
  ) then
    raise exception 'Group coach must be academy staff' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger groups_check_coach
  before insert or update of coach_membership_id on public.groups
  for each row execute function public.groups_check_coach();

-- New assignments only use active courts and active students. A group may
-- keep a court or student that was deactivated later.
create function public.groups_check_court()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.court_id is not null
     and (tg_op = 'INSERT' or new.court_id is distinct from old.court_id)
     and not exists (select 1 from public.courts c where c.id = new.court_id and c.is_active) then
    raise exception 'Court is not active' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger groups_check_court
  before insert or update of court_id on public.groups
  for each row execute function public.groups_check_court();

create function public.group_students_check_active()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.students s where s.id = new.student_id and s.is_active) then
    raise exception 'Student is not active' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger group_students_check_active
  before insert on public.group_students
  for each row execute function public.group_students_check_active();

-- Slots of the same group may not overlap on the same day (back-to-back is
-- fine). A per-group lock makes two simultaneous inserts take turns, so the
-- second one sees the first.
create function public.group_schedules_check_overlap()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('group_schedules:' || new.group_id::text));
  if exists (
    select 1 from public.group_schedules s
    where s.group_id = new.group_id
      and s.weekday = new.weekday
      and s.start_time < new.end_time
      and new.start_time < s.end_time
  ) then
    raise exception 'Schedule overlaps another slot' using errcode = '23P01';
  end if;
  return new;
end;
$$;

create trigger group_schedules_check_overlap
  before insert on public.group_schedules
  for each row execute function public.group_schedules_check_overlap();

-- Only owners may archive or restore a group (same rule as students).
-- Applies to app users only; admins in the SQL editor are not blocked.
create function public.groups_guard_is_active()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active is distinct from old.is_active
     and current_user = 'authenticated'
     and not public.has_academy_role(old.academy_id, array['owner']::public.academy_role[]) then
    raise exception 'Only owners can change group status' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger groups_guard_is_active
  before update on public.groups
  for each row execute function public.groups_guard_is_active();

-- ---------------------------------------------------------------------------
-- RLS: owners and coaches of the academy manage groups, schedules and members.
-- ---------------------------------------------------------------------------
alter table public.groups enable row level security;
alter table public.group_schedules enable row level security;
alter table public.group_students enable row level security;

create policy "Staff read groups" on public.groups for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create groups" on public.groups for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff update groups" on public.groups for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Staff read schedules" on public.group_schedules for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff add schedules" on public.group_schedules for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff remove schedules" on public.group_schedules for delete to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Staff read group students" on public.group_students for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff add group students" on public.group_students for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff remove group students" on public.group_students for delete to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

-- ---------------------------------------------------------------------------
-- Explicit privileges (this Supabase project does not grant them by default).
-- academy_id never changes after insert. Groups are not deleted; schedules
-- are removed and added again instead of edited.
-- ---------------------------------------------------------------------------
revoke all on public.groups, public.group_schedules, public.group_students from anon, authenticated;

grant select on public.groups to authenticated;
grant insert (id, academy_id, name, coach_membership_id, court_id) on public.groups to authenticated;
grant update (name, coach_membership_id, court_id, is_active) on public.groups to authenticated;

grant select, delete on public.group_schedules to authenticated;
grant insert (academy_id, group_id, weekday, start_time, end_time) on public.group_schedules to authenticated;

grant select, delete on public.group_students to authenticated;
grant insert (academy_id, group_id, student_id) on public.group_students to authenticated;
