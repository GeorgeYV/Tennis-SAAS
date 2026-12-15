-- Module 4 (family portal), part 2: schedule and attendance for families.
-- Families do not get direct access to groups, sessions or attendance (those
-- rows cover every student of the academy). Instead, two read-only functions
-- return only the rows of the students linked to the signed-in account.

-- ---------------------------------------------------------------------------
-- list_my_schedules: weekly classes of every linked student, from active
-- groups only, with the court and the coach's display name.
-- ---------------------------------------------------------------------------
create or replace function public.list_my_schedules()
returns table (
  student_id uuid,
  group_name text,
  weekday smallint,
  start_time time,
  end_time time,
  court_name text,
  coach_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.student_id, g.name, gs.weekday, gs.start_time, gs.end_time, c.name, m.display_name
  from public.student_family_links l
  join public.group_students gst on gst.academy_id = l.academy_id and gst.student_id = l.student_id
  join public.groups g on g.academy_id = gst.academy_id and g.id = gst.group_id and g.is_active
  join public.group_schedules gs on gs.academy_id = g.academy_id and gs.group_id = g.id
  left join public.courts c on c.academy_id = g.academy_id and c.id = g.court_id
  left join public.memberships m on m.academy_id = g.academy_id and m.id = g.coach_membership_id
  where l.user_id = auth.uid()
  order by gs.weekday, gs.start_time, g.name;
$$;

revoke execute on function public.list_my_schedules() from public, anon;
grant execute on function public.list_my_schedules() to authenticated;

-- ---------------------------------------------------------------------------
-- list_my_attendance: latest attendance marks of one linked student.
-- Returns nothing when the student is not linked to the signed-in account.
-- ---------------------------------------------------------------------------
drop function if exists public.list_my_attendance(uuid, integer);
create function public.list_my_attendance(p_student_id uuid, p_limit integer default 30)
returns table (
  session_id uuid,
  session_date date,
  start_time time,
  group_name text,
  status public.attendance_status
)
language sql
stable
security definer
set search_path = ''
as $$
  select ts.id, ts.session_date, ts.start_time, g.name, a.status
  from public.student_family_links l
  join public.attendance a on a.academy_id = l.academy_id and a.student_id = l.student_id
  join public.training_sessions ts on ts.academy_id = a.academy_id and ts.id = a.session_id
  join public.groups g on g.academy_id = ts.academy_id and g.id = ts.group_id
  where l.user_id = auth.uid()
    and l.student_id = p_student_id
  order by ts.session_date desc, ts.start_time desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

revoke execute on function public.list_my_attendance(uuid, integer) from public, anon;
grant execute on function public.list_my_attendance(uuid, integer) to authenticated;
