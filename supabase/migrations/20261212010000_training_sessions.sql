-- Module 2: training sessions and their time blocks.
-- A session is one class of a group on a date, with an optional court and
-- coach (prefilled from the group). Its plan is an ordered list of blocks;
-- each block uses a drill from the library or is a free block.
-- Composite foreign keys (academy_id, id) keep every link inside one academy.

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  group_id uuid not null,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  court_id uuid,
  coach_membership_id uuid,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  -- One class per group and start time; the "Hoy" screen relies on it.
  unique (group_id, session_date, start_time),
  unique (academy_id, id),
  foreign key (academy_id, group_id) references public.groups (academy_id, id),
  foreign key (academy_id, court_id) references public.courts (academy_id, id),
  -- Removing a coach from the academy leaves the session without a coach.
  foreign key (academy_id, coach_membership_id)
    references public.memberships (academy_id, id) on delete set null (coach_membership_id)
);

create index training_sessions_academy_date_idx on public.training_sessions (academy_id, session_date);

create table public.session_blocks (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null,
  session_id uuid not null,
  position smallint not null check (position between 1 and 50),
  drill_id uuid,
  -- Copied from the drill when added, so the plan stays readable even if
  -- the drill is renamed or archived later.
  title text not null check (char_length(btrim(title)) between 1 and 80),
  duration_minutes smallint not null check (duration_minutes between 1 and 180),
  objective text check (objective is null or char_length(objective) <= 500),
  unique (session_id, position),
  foreign key (academy_id, session_id) references public.training_sessions (academy_id, id) on delete cascade,
  foreign key (academy_id, drill_id) references public.drills (academy_id, id)
);

create index session_blocks_academy_id_idx on public.session_blocks (academy_id);

-- ---------------------------------------------------------------------------
-- Rules foreign keys cannot express.
-- New sessions need an active group; a new court must be active; the coach
-- must be academy staff (not a player). AFTER triggers, so a retried insert
-- first hits the primary key (and the app recovers it).
-- ---------------------------------------------------------------------------
create function public.training_sessions_check_links()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT'
     and not exists (select 1 from public.groups g where g.id = new.group_id and g.is_active) then
    raise exception 'Group is not active' using errcode = '23514';
  end if;
  if new.court_id is not null
     and (tg_op = 'INSERT' or new.court_id is distinct from old.court_id)
     and not exists (select 1 from public.courts c where c.id = new.court_id and c.is_active) then
    raise exception 'Court is not active' using errcode = '23514';
  end if;
  if new.coach_membership_id is not null
     and (tg_op = 'INSERT' or new.coach_membership_id is distinct from old.coach_membership_id)
     and not exists (
       select 1 from public.memberships m
       where m.id = new.coach_membership_id
         and m.academy_id = new.academy_id
         and m.role in ('owner', 'coach')
     ) then
    raise exception 'Session coach must be academy staff' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger training_sessions_check_links
  after insert or update on public.training_sessions
  for each row execute function public.training_sessions_check_links();

-- ---------------------------------------------------------------------------
-- Saves the whole plan of a session in one transaction: the old blocks are
-- replaced by the given list, in order. SECURITY INVOKER, so RLS and grants
-- apply to every statement as if the app had run them.
-- p_blocks: [{ "drill_id": uuid|null, "title": text, "duration_minutes": int,
--              "objective": text|null }, ...]
-- ---------------------------------------------------------------------------
create function public.replace_session_blocks(p_session_id uuid, p_blocks jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_academy_id uuid;
begin
  if jsonb_typeof(p_blocks) is distinct from 'array' then
    raise exception 'Blocks must be a list' using errcode = '22023';
  end if;

  -- RLS hides sessions of other academies, so this also checks access.
  select s.academy_id into v_academy_id
  from public.training_sessions s
  where s.id = p_session_id
  for update;
  if v_academy_id is null then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;

  delete from public.session_blocks where session_id = p_session_id;

  insert into public.session_blocks (academy_id, session_id, position, drill_id, title, duration_minutes, objective)
  select v_academy_id, p_session_id, b.ordinality::smallint,
         nullif(b.value ->> 'drill_id', '')::uuid,
         btrim(b.value ->> 'title'),
         (b.value ->> 'duration_minutes')::smallint,
         nullif(btrim(b.value ->> 'objective'), '')
  from jsonb_array_elements(p_blocks) with ordinality as b(value, ordinality);
end;
$$;

revoke all on function public.replace_session_blocks(uuid, jsonb) from public, anon;
grant execute on function public.replace_session_blocks(uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS: owners and coaches of the academy plan sessions.
-- ---------------------------------------------------------------------------
alter table public.training_sessions enable row level security;
alter table public.session_blocks enable row level security;

create policy "Staff read sessions" on public.training_sessions for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create sessions" on public.training_sessions for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff update sessions" on public.training_sessions for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff delete sessions" on public.training_sessions for delete to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

create policy "Staff read blocks" on public.session_blocks for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff add blocks" on public.session_blocks for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff remove blocks" on public.session_blocks for delete to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

-- ---------------------------------------------------------------------------
-- Explicit privileges (this Supabase project does not grant them by default).
-- academy_id and group_id never change after insert. Blocks are only
-- replaced as a whole (delete + insert), never edited in place.
-- The app sends a new session id on each create attempt; the unique
-- (group, date, start time) rule prevents duplicates.
-- ---------------------------------------------------------------------------
revoke all on public.training_sessions, public.session_blocks from anon, authenticated;

grant select, delete on public.training_sessions to authenticated;
grant insert (id, academy_id, group_id, session_date, start_time, end_time, court_id, coach_membership_id)
  on public.training_sessions to authenticated;
grant update (session_date, start_time, end_time, court_id, coach_membership_id)
  on public.training_sessions to authenticated;

grant select, delete on public.session_blocks to authenticated;
grant insert (academy_id, session_id, position, drill_id, title, duration_minutes, objective)
  on public.session_blocks to authenticated;
