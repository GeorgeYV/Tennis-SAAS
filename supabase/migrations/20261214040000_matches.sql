-- Module 3: match log.
-- Competitive matches a student played (tournaments, league, friendlies),
-- recorded by owners and coaches: date, event, opponent, surface, score by
-- sets, result and what to work on next. Players and parents do not see
-- matches yet.

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  student_id uuid not null,
  played_on date not null check (played_on between date '2000-01-01' and date '2100-12-31'),
  -- Tournament or event name; empty for a friendly.
  tournament text check (tournament is null or char_length(btrim(tournament)) between 1 and 120),
  opponent text not null check (char_length(btrim(opponent)) between 1 and 120),
  surface public.court_surface not null,
  result text not null check (result in ('won', 'lost')),
  -- How it ended: played out, one player retired, or walkover (no sets played).
  ending text not null default 'completed' check (ending in ('completed', 'retired', 'walkover')),
  -- Games per set, from the student's side and the opponent's side, in order.
  -- A match tie-break counts as a set (e.g. 10-8).
  player_games smallint[] not null default '{}',
  opponent_games smallint[] not null default '{}',
  to_improve text check (to_improve is null or char_length(btrim(to_improve)) between 1 and 500),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (academy_id, student_id) references public.students (academy_id, id),
  constraint matches_sets_check check (
    cardinality(player_games) = cardinality(opponent_games)
    and cardinality(player_games) <= 5
    and (cardinality(player_games) = 0 or (array_ndims(player_games) = 1 and array_ndims(opponent_games) = 1))
    and array_position(player_games, null) is null
    and array_position(opponent_games, null) is null
    and 0 <= all (player_games) and 30 >= all (player_games)
    and 0 <= all (opponent_games) and 30 >= all (opponent_games)
  ),
  -- A walkover has no sets; any other match has at least one.
  constraint matches_ending_sets_check check ((ending = 'walkover') = (cardinality(player_games) = 0))
);

create index matches_student_idx on public.matches (academy_id, student_id, played_on desc);

-- ---------------------------------------------------------------------------
-- New matches only for active students (app users only; admins in the SQL
-- editor are not blocked). Existing matches stay editable after a student
-- leaves, to fix mistakes.
-- ---------------------------------------------------------------------------
create function public.matches_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not exists (
    select 1 from public.students s
    where s.academy_id = new.academy_id and s.id = new.student_id and s.is_active
  ) then
    raise exception 'Student is not active' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger matches_guard
  before insert on public.matches
  for each row execute function public.matches_guard();

-- RLS: owners and coaches of the academy read, add and edit its matches.
-- The author may delete their own match; the owner may delete any.
alter table public.matches enable row level security;

create policy "Staff read matches" on public.matches for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create matches" on public.matches for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff edit matches" on public.matches for update to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Authors and owners delete matches" on public.matches for delete to authenticated
  using (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (created_by = auth.uid() and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  );

-- Explicit privileges (this Supabase project does not grant them by default).
-- The client may send its own id so a retried save cannot make a duplicate.
-- The student, academy and author of a match never change.
revoke all on public.matches from anon, authenticated;
grant select, delete on public.matches to authenticated;
grant insert (id, academy_id, student_id, played_on, tournament, opponent, surface, result, ending,
  player_games, opponent_games, to_improve) on public.matches to authenticated;
grant update (played_on, tournament, opponent, surface, result, ending, player_games, opponent_games,
  to_improve) on public.matches to authenticated;
