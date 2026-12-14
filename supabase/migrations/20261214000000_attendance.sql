-- Module 2: attendance and the 3-absences alert.
-- Staff mark each student of a session as present, absent or excused.
-- When a student has 3 absences in a row in the same group ("excused" does
-- not count as an absence), the database opens an alert that the academy
-- owner sees on the "Hoy" screen and marks as reviewed.

create type public.attendance_status as enum ('present', 'absent', 'excused');

create table public.attendance (
  academy_id uuid not null,
  session_id uuid not null,
  student_id uuid not null,
  status public.attendance_status not null,
  recorded_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (session_id, student_id),
  -- A session with attendance cannot be deleted, so history is kept.
  foreign key (academy_id, session_id) references public.training_sessions (academy_id, id),
  foreign key (academy_id, student_id) references public.students (academy_id, id)
);

create index attendance_academy_id_idx on public.attendance (academy_id);
create index attendance_student_id_idx on public.attendance (student_id);

create table public.attendance_alerts (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null,
  student_id uuid not null,
  group_id uuid not null,
  -- The session whose mark completed the 3 absences in a row.
  session_id uuid not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  foreign key (academy_id, student_id) references public.students (academy_id, id),
  foreign key (academy_id, group_id) references public.groups (academy_id, id),
  foreign key (academy_id, session_id) references public.training_sessions (academy_id, id)
);

-- At most one open alert per student and group.
create unique index attendance_alerts_open_idx on public.attendance_alerts (student_id, group_id) where resolved_at is null;
create index attendance_alerts_academy_id_idx on public.attendance_alerts (academy_id);

-- ---------------------------------------------------------------------------
-- New attendance rows only for active students who belong to the session's
-- group. A row stays valid if the student later leaves the group.
-- ---------------------------------------------------------------------------
create function public.attendance_check_student()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.training_sessions s
    join public.group_students gs on gs.group_id = s.group_id and gs.student_id = new.student_id
    join public.students st on st.id = new.student_id and st.is_active
    where s.id = new.session_id
  ) then
    raise exception 'Student is not in this group' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger attendance_check_student
  before insert on public.attendance
  for each row execute function public.attendance_check_student();

create function public.attendance_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.recorded_by := auth.uid();
  return new;
end;
$$;

create trigger attendance_touch
  before update on public.attendance
  for each row execute function public.attendance_touch();

-- ---------------------------------------------------------------------------
-- Opens an alert after the third absence in a row of a student in a group.
-- "In a row" follows the order of the group's sessions where the student
-- has a mark. SECURITY DEFINER because app users cannot insert alerts
-- directly; it only reads and writes rows of the same academy as the mark.
-- ---------------------------------------------------------------------------
create function public.attendance_check_absences()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_absences int;
begin
  if new.status <> 'absent' then
    return null;
  end if;

  select s.group_id into v_group_id from public.training_sessions s where s.id = new.session_id;

  select count(*) filter (where last3.status = 'absent') into v_absences
  from (
    select a.status
    from public.attendance a
    join public.training_sessions s on s.id = a.session_id
    where a.student_id = new.student_id
      and s.group_id = v_group_id
    order by s.session_date desc, s.start_time desc
    limit 3
  ) as last3;

  if v_absences = 3 then
    insert into public.attendance_alerts (academy_id, student_id, group_id, session_id)
    values (new.academy_id, new.student_id, v_group_id, new.session_id)
    on conflict (student_id, group_id) where resolved_at is null do nothing;
  end if;
  return null;
end;
$$;

revoke all on function public.attendance_check_absences() from public, anon, authenticated;

create trigger attendance_check_absences
  after insert or update of status on public.attendance
  for each row execute function public.attendance_check_absences();

-- ---------------------------------------------------------------------------
-- Records one mark (insert or change). SECURITY INVOKER, so RLS and grants
-- apply as if the app had written the row itself.
-- ---------------------------------------------------------------------------
create function public.set_attendance(p_session_id uuid, p_student_id uuid, p_status public.attendance_status)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_academy_id uuid;
begin
  -- RLS hides sessions of other academies, so this also checks access.
  select s.academy_id into v_academy_id from public.training_sessions s where s.id = p_session_id;
  if v_academy_id is null then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;

  insert into public.attendance (academy_id, session_id, student_id, status)
  values (v_academy_id, p_session_id, p_student_id, p_status)
  on conflict (session_id, student_id) do update set status = excluded.status
  where public.attendance.status is distinct from excluded.status;
end;
$$;

revoke all on function public.set_attendance(uuid, uuid, public.attendance_status) from public, anon;
grant execute on function public.set_attendance(uuid, uuid, public.attendance_status) to authenticated;

-- Marks an alert as reviewed. Only owners pass the RLS update policy.
create function public.resolve_attendance_alert(p_alert_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.attendance_alerts
  set resolved_at = now(), resolved_by = auth.uid()
  where id = p_alert_id and resolved_at is null;
  if not found then
    raise exception 'Alert not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.resolve_attendance_alert(uuid) from public, anon;
grant execute on function public.resolve_attendance_alert(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS: staff read and record attendance; only owners see and resolve alerts.
-- ---------------------------------------------------------------------------
alter table public.attendance enable row level security;
alter table public.attendance_alerts enable row level security;

create policy "Staff read attendance" on public.attendance for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff record attendance" on public.attendance for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff change attendance" on public.attendance for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Owners read alerts" on public.attendance_alerts for select to authenticated
  using (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));
create policy "Owners resolve alerts" on public.attendance_alerts for update to authenticated
  using (public.has_academy_role(academy_id, array['owner']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));

-- ---------------------------------------------------------------------------
-- Explicit privileges (this Supabase project does not grant them by default).
-- Marks are never deleted; alerts are created only by the trigger.
-- ---------------------------------------------------------------------------
revoke all on public.attendance, public.attendance_alerts from anon, authenticated;

grant select on public.attendance to authenticated;
grant insert (academy_id, session_id, student_id, status) on public.attendance to authenticated;
grant update (status) on public.attendance to authenticated;

grant select on public.attendance_alerts to authenticated;
grant update (resolved_at, resolved_by) on public.attendance_alerts to authenticated;
