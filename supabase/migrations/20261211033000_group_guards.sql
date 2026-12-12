-- Module 1: extra rules for groups, enforced in the database.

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
