-- Module 2: fixes to attendance after review. Safe to run after
-- 20261214000000_attendance.sql (it only replaces functions and grants).

-- 1. Two marks saved at the same moment could each miss the other and skip
--    the alert. A lock per student and group makes the second wait for the
--    first to commit, so it counts both.
create or replace function public.attendance_check_absences()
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
  perform pg_advisory_xact_lock(hashtextextended(new.student_id::text || v_group_id::text, 0));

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

-- 2. Corrections of an existing mark update it first, so they work even if
--    the student has left the group since. New marks still need an active
--    group member. With p_only_if_unmarked, an existing mark is kept (used
--    by "mark the rest present", so it never overwrites a colleague's mark).
drop function if exists public.set_attendance(uuid, uuid, public.attendance_status);

create or replace function public.set_attendance(
  p_session_id uuid,
  p_student_id uuid,
  p_status public.attendance_status,
  p_only_if_unmarked boolean default false
)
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

  if not p_only_if_unmarked then
    update public.attendance a
    set status = p_status
    where a.session_id = p_session_id and a.student_id = p_student_id and a.status is distinct from p_status;
  end if;

  insert into public.attendance (academy_id, session_id, student_id, status)
  select v_academy_id, p_session_id, p_student_id, p_status
  where not exists (
    select 1 from public.attendance a where a.session_id = p_session_id and a.student_id = p_student_id
  )
  on conflict (session_id, student_id) do nothing;

  -- A bulk insert may have added the row after the first update: a manual
  -- mark must still win, so update again.
  if not p_only_if_unmarked and not found then
    update public.attendance a
    set status = p_status
    where a.session_id = p_session_id and a.student_id = p_student_id and a.status is distinct from p_status;
  end if;
end;
$$;

revoke all on function public.set_attendance(uuid, uuid, public.attendance_status, boolean) from public, anon;
grant execute on function public.set_attendance(uuid, uuid, public.attendance_status, boolean) to authenticated;

-- 3. A session with attendance keeps its date and start time, because the
--    order of sessions decides the "3 absences in a row" rule.
create or replace function public.training_sessions_lock_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.session_date, new.start_time) is distinct from (old.session_date, old.start_time)
     and exists (select 1 from public.attendance a where a.session_id = old.id) then
    raise exception 'Session has attendance' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists training_sessions_lock_schedule on public.training_sessions;
create trigger training_sessions_lock_schedule
  before update of session_date, start_time on public.training_sessions
  for each row execute function public.training_sessions_lock_schedule();

-- 4. Alerts are only closed through resolve_attendance_alert, which records
--    who closed them and when. No direct column writes.
revoke update on public.attendance_alerts from authenticated;

create or replace function public.resolve_attendance_alert(p_alert_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.attendance_alerts al
  set resolved_at = now(), resolved_by = auth.uid()
  where al.id = p_alert_id
    and al.resolved_at is null
    and public.has_academy_role(al.academy_id, array['owner']::public.academy_role[]);
  if not found then
    raise exception 'Alert not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.resolve_attendance_alert(uuid) from public, anon;
grant execute on function public.resolve_attendance_alert(uuid) to authenticated;
