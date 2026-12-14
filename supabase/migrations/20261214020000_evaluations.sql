-- Module 3: periodic player evaluations.
-- Owners and coaches rate a student from 1 to 5 on six strokes plus four
-- physical and mental areas, tick quick improvement tags and write two
-- short closing notes. An evaluation starts as a draft and is then
-- published. A published evaluation is final: nobody edits it from the app,
-- and only the owner may delete it. Players and parents do not see
-- evaluations yet (a later module adds their read-only portal).

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  student_id uuid not null,
  evaluated_on date not null default current_date
    check (evaluated_on between date '2000-01-01' and date '2100-12-31'),
  -- Strokes, 1 (needs a lot of work) to 5 (excellent). Null = not rated.
  forehand smallint check (forehand between 1 and 5),
  backhand smallint check (backhand between 1 and 5),
  volley smallint check (volley between 1 and 5),
  smash smallint check (smash between 1 and 5),
  first_serve smallint check (first_serve between 1 and 5),
  second_serve smallint check (second_serve between 1 and 5),
  -- Physical and mental.
  mobility smallint check (mobility between 1 and 5),
  endurance smallint check (endurance between 1 and 5),
  focus smallint check (focus between 1 and 5),
  attitude smallint check (attitude between 1 and 5),
  -- Quick improvement tags as "area:tag" keys (the list lives in the app).
  tags text[] not null default '{}' check (
    cardinality(tags) <= 40
    and array_position(tags, null) is null
    and (cardinality(tags) = 0 or array_to_string(tags, ',') ~ '^[a-z_]{1,30}:[a-z_]{1,30}(,[a-z_]{1,30}:[a-z_]{1,30})*$')
  ),
  -- "Mayor fortaleza hoy" and "Objetivo próximo mes".
  strength text check (strength is null or char_length(btrim(strength)) between 1 and 300),
  next_goal text check (next_goal is null or char_length(btrim(next_goal)) between 1 and 300),
  is_published boolean not null default false,
  -- Set by the database when the evaluation is published.
  published_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  -- At least one area must be rated.
  check (num_nonnulls(forehand, backhand, volley, smash, first_serve, second_serve,
                      mobility, endurance, focus, attitude) > 0),
  -- The student must belong to the same academy.
  foreign key (academy_id, student_id) references public.students (academy_id, id)
);

create index evaluations_student_idx on public.evaluations (academy_id, student_id, evaluated_on desc);

-- ---------------------------------------------------------------------------
-- Rules that RLS cannot express (they apply to app users only; admins in the
-- SQL editor are not blocked):
--  * new evaluations only for active students;
--  * published evaluations cannot be changed;
--  * published_at is stamped by the database, never by the client.
-- ---------------------------------------------------------------------------
create function public.evaluations_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if current_user = 'authenticated' and not exists (
      select 1 from public.students s
      where s.academy_id = new.academy_id and s.id = new.student_id and s.is_active
    ) then
      raise exception 'Student is not active' using errcode = '23514';
    end if;
    new.published_at := case when new.is_published then now() end;
    return new;
  end if;

  if old.is_published and current_user = 'authenticated' then
    raise exception 'Evaluation is published' using errcode = '42501';
  end if;
  if new.is_published and not old.is_published then
    new.published_at := now();
  elsif not new.is_published then
    new.published_at := null;
  end if;
  return new;
end;
$$;

create trigger evaluations_guard
  before insert or update on public.evaluations
  for each row execute function public.evaluations_guard();

-- RLS: owners and coaches of the academy read and write its evaluations.
-- Coaches may delete drafts; owners may delete any evaluation.
alter table public.evaluations enable row level security;

create policy "Staff read evaluations" on public.evaluations for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create evaluations" on public.evaluations for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff update evaluations" on public.evaluations for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff delete drafts, owners delete any" on public.evaluations for delete to authenticated
  using (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (not is_published and public.has_academy_role(academy_id, array['coach']::public.academy_role[]))
  );

-- Explicit privileges (this Supabase project does not grant them by default).
-- academy_id and student_id never change after insert.
-- The client may send its own id so a retried create cannot make a duplicate.
revoke all on public.evaluations from anon, authenticated;
grant select, delete on public.evaluations to authenticated;
grant insert (
  id, academy_id, student_id, evaluated_on,
  forehand, backhand, volley, smash, first_serve, second_serve,
  mobility, endurance, focus, attitude, tags, strength, next_goal, is_published
) on public.evaluations to authenticated;
grant update (
  evaluated_on,
  forehand, backhand, volley, smash, first_serve, second_serve,
  mobility, endurance, focus, attitude, tags, strength, next_goal, is_published
) on public.evaluations to authenticated;
