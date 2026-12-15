-- Module 5 / PR 18: director dashboard.
-- 1. students.deactivated_at, so the dashboard can count students who left.
-- 2. get_director_dashboard(): owner-only metrics for the last 30 days
--    compared with the 30 days before.

-- ---------------------------------------------------------------------------
-- 1. When a student was deactivated. Set by the database only.
-- Students deactivated before this migration keep null (date unknown).
-- ---------------------------------------------------------------------------
alter table public.students add column deactivated_at timestamptz;

create function public.students_track_deactivation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active is distinct from old.is_active then
    new.deactivated_at := case when new.is_active then null else now() end;
  else
    -- Clients cannot write the column (no update grant); this also keeps
    -- other edits from touching it. Staff who read students can read it.
    new.deactivated_at := old.deactivated_at;
  end if;
  return new;
end;
$$;

create trigger students_track_deactivation
  before update on public.students
  for each row execute function public.students_track_deactivation();

-- ---------------------------------------------------------------------------
-- 2. Dashboard metrics.
-- SECURITY INVOKER: every read below also goes through the caller's RLS.
-- p_today is the caller's local date and p_time_zone their IANA time zone
-- (e.g. 'America/Lima'), so "the last 30 days" match the academy's calendar.
-- ---------------------------------------------------------------------------
create function public.get_director_dashboard(p_academy_id uuid, p_today date, p_time_zone text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_cur_from date := p_today - 29;
  v_prev_from date := p_today - 59;
  v_prev_to date := p_today - 30;
  v_eval_cutoff date := p_today - 60;
  v_result jsonb;
begin
  if not public.has_academy_role(p_academy_id, array['owner']::public.academy_role[]) then
    raise exception 'Only owners can see the dashboard' using errcode = '42501';
  end if;
  if p_today is null or abs(p_today - current_date) > 2 then
    raise exception 'Invalid date' using errcode = '22023';
  end if;
  if p_time_zone is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = p_time_zone) then
    raise exception 'Invalid time zone' using errcode = '22023';
  end if;

  with
  students_in as (
    select s.id, s.first_name, s.last_name, s.is_active,
           (s.created_at at time zone p_time_zone)::date as created_on,
           (s.deactivated_at at time zone p_time_zone)::date as deactivated_on
    from public.students s
    where s.academy_id = p_academy_id
  ),
  marks as (
    select ts.session_date, a.status
    from public.attendance a
    join public.training_sessions ts on ts.id = a.session_id
    where a.academy_id = p_academy_id
      and ts.session_date between v_prev_from and p_today
  ),
  last_eval as (
    select e.student_id, max(e.evaluated_on) as last_on
    from public.evaluations e
    where e.academy_id = p_academy_id and e.is_published
    group by e.student_id
  ),
  pending_eval as (
    select s.id, s.first_name, s.last_name, le.last_on
    from students_in s
    left join last_eval le on le.student_id = s.id
    where s.is_active and (le.last_on is null or le.last_on < v_eval_cutoff)
  ),
  staff as (
    select m.id, m.user_id, m.role, m.display_name
    from public.memberships m
    where m.academy_id = p_academy_id and m.role in ('owner', 'coach')
  )
  select jsonb_build_object(
    'students', (
      select jsonb_build_object(
        'active', count(*) filter (where is_active),
        'new_current', count(*) filter (where created_on between v_cur_from and p_today),
        'new_previous', count(*) filter (where created_on between v_prev_from and v_prev_to),
        'left_current', count(*) filter (where deactivated_on between v_cur_from and p_today),
        'left_previous', count(*) filter (where deactivated_on between v_prev_from and v_prev_to)
      )
      from students_in
    ),
    'attendance', (
      select jsonb_build_object(
        'present_current', count(*) filter (where session_date >= v_cur_from and status = 'present'),
        'marked_current', count(*) filter (where session_date >= v_cur_from),
        'present_previous', count(*) filter (where session_date <= v_prev_to and status = 'present'),
        'marked_previous', count(*) filter (where session_date <= v_prev_to)
      )
      from marks
    ),
    -- Students with at least one open alert (a student can have one per group).
    'open_alerts', (
      select count(distinct al.student_id)
      from public.attendance_alerts al
      where al.academy_id = p_academy_id and al.resolved_at is null
    ),
    'pending_evaluations', jsonb_build_object(
      'total', (select count(*) from pending_eval),
      'students', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', p.id,
                 'first_name', p.first_name,
                 'last_name', p.last_name,
                 'last_evaluated_on', p.last_on
               ) order by p.last_on nulls first, p.last_name, p.first_name)
        from (select * from pending_eval order by last_on nulls first, last_name, first_name limit 20) p
      ), '[]'::jsonb)
    ),
    'coaches', coalesce((
      select jsonb_agg(jsonb_build_object(
               'membership_id', st.id,
               'role', st.role,
               'display_name', st.display_name,
               'classes', (
                 select count(*)
                 from public.training_sessions ts
                 where ts.academy_id = p_academy_id
                   and ts.coach_membership_id = st.id
                   and ts.session_date between v_cur_from and p_today
                   and exists (select 1 from public.attendance a where a.session_id = ts.id)
               ),
               'evaluations', (
                 select count(*)
                 from public.evaluations e
                 where e.academy_id = p_academy_id
                   and e.created_by = st.user_id
                   and (e.created_at at time zone p_time_zone)::date between v_cur_from and p_today
               ),
               'notes', (
                 select count(*)
                 from public.student_notes n
                 where n.academy_id = p_academy_id
                   and n.created_by = st.user_id
                   and (n.created_at at time zone p_time_zone)::date between v_cur_from and p_today
               )
             ) order by st.role, st.display_name nulls last)
      from staff st
    ), '[]'::jsonb)
  )
  into v_result;

  return v_result;
end;
$$;

revoke execute on function public.get_director_dashboard(uuid, date, text) from public, anon;
grant execute on function public.get_director_dashboard(uuid, date, text) to authenticated;
