-- Module 1: extra rules for groups, enforced in the database.

-- New assignments only use active courts and active students. A group may
-- keep a court or student that was deactivated later. AFTER triggers, so a
-- retried insert first hits the primary key (and the app recovers it); an
-- error here still rolls the write back.
create or replace function public.groups_check_court()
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

drop trigger if exists groups_check_court on public.groups;
create trigger groups_check_court
  after insert or update of court_id on public.groups
  for each row execute function public.groups_check_court();

create or replace function public.group_students_check_active()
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

drop trigger if exists group_students_check_active on public.group_students;
create trigger group_students_check_active
  after insert on public.group_students
  for each row execute function public.group_students_check_active();

-- Slots of the same group may not overlap on the same day (back-to-back is
-- fine: ranges are [start, end)). An exclusion constraint is safe under any
-- isolation level and with simultaneous inserts. btree_gist lets the GiST
-- index compare group_id and weekday with "=".
create extension if not exists btree_gist with schema extensions;

-- Replaces an earlier draft of this file that used a trigger (safe to re-run).
drop trigger if exists group_schedules_check_overlap on public.group_schedules;
drop function if exists public.group_schedules_check_overlap();
alter table public.group_schedules drop constraint if exists group_schedules_no_overlap;

alter table public.group_schedules
  add constraint group_schedules_no_overlap exclude using gist (
    group_id with =,
    weekday with =,
    tsrange(date '2000-01-01' + start_time, date '2000-01-01' + end_time) with &&
  );
