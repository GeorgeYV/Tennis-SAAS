-- Module 4, PR 16: family progress feed.
-- Family accounts (role "player") linked to a student now read, for that
-- student only:
--   * published evaluations (drafts stay hidden),
--   * notes the staff chose to share ("Compartir con la familia", off by default),
--   * before/after videos (rows, and the files those rows point to).
-- They never write any of these. A small table remembers when each family
-- account last opened a student's feed, to show "Nuevo" in the app.
-- Re-runnable: it can be executed again without errors.

-- ---------------------------------------------------------------------------
-- Helper: is the signed-in account a family account linked to this student?
-- SECURITY DEFINER so policies on other tables do not depend on the RLS of
-- student_family_links.
-- ---------------------------------------------------------------------------
create or replace function public.is_family_of_student(p_academy_id uuid, p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.student_family_links l
    where l.academy_id = p_academy_id
      and l.student_id = p_student_id
      and l.user_id = auth.uid()
  );
$$;

revoke all on function public.is_family_of_student(uuid, uuid) from public, anon;
grant execute on function public.is_family_of_student(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Notes: "share with the family" switch.
-- shared_at is set by the database when the switch turns on (and cleared
-- when it turns off), so "Nuevo" follows the moment the note was shared.
-- ---------------------------------------------------------------------------
alter table public.student_notes add column if not exists shared_with_family boolean not null default false;
alter table public.student_notes add column if not exists shared_at timestamptz;

create or replace function public.student_notes_set_shared_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.shared_with_family then
    new.shared_at := null;
  elsif tg_op = 'INSERT' or not old.shared_with_family then
    new.shared_at := now();
  else
    new.shared_at := old.shared_at;
  end if;
  return new;
end;
$$;

drop trigger if exists student_notes_set_shared_at on public.student_notes;
create trigger student_notes_set_shared_at
  before insert or update on public.student_notes
  for each row execute function public.student_notes_set_shared_at();

-- The author (still staff) or the owner can turn sharing on or off.
drop policy if exists "Authors and owners share notes" on public.student_notes;
create policy "Authors and owners share notes" on public.student_notes for update to authenticated
  using (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (created_by = auth.uid() and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  )
  with check (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (created_by = auth.uid() and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  );

grant insert (shared_with_family) on public.student_notes to authenticated;
grant update (shared_with_family) on public.student_notes to authenticated;

drop policy if exists "Families read shared notes" on public.student_notes;
create policy "Families read shared notes" on public.student_notes for select to authenticated
  using (shared_with_family and public.is_family_of_student(academy_id, student_id));

-- ---------------------------------------------------------------------------
-- Evaluations: families read published ones only.
-- ---------------------------------------------------------------------------
drop policy if exists "Families read published evaluations" on public.evaluations;
create policy "Families read published evaluations" on public.evaluations for select to authenticated
  using (is_published and public.is_family_of_student(academy_id, student_id));

-- ---------------------------------------------------------------------------
-- Videos: families read the rows and the files of their students.
-- ---------------------------------------------------------------------------
drop policy if exists "Families read videos" on public.student_videos;
create policy "Families read videos" on public.student_videos for select to authenticated
  using (public.is_family_of_student(academy_id, student_id));

drop policy if exists "Families read student videos" on storage.objects;
create policy "Families read student videos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-videos'
    and public.is_family_of_student(
      public.academy_id_from_storage_path(name),
      public.student_id_from_storage_path(name)
    )
    -- Only files already registered as a video (an interrupted upload can
    -- leave a file with no row: that one stays staff-only).
    and exists (select 1 from public.student_videos v where v.storage_path = name)
  );

-- ---------------------------------------------------------------------------
-- "Nuevo": when each family account last opened each student's feed.
-- Only reachable through the functions below.
-- ---------------------------------------------------------------------------
create table if not exists public.family_feed_seen (
  student_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  seen_at timestamptz not null,
  primary key (student_id, user_id),
  foreign key (student_id, user_id) references public.student_family_links (student_id, user_id) on delete cascade
);

alter table public.family_feed_seen enable row level security;
revoke all on public.family_feed_seen from anon, authenticated;

-- Opening a student's page takes two steps, so nothing the page did not load
-- is marked as seen:
--   1. get_feed_visit: the previous visit (null the first time), to tag what
--      is newer as "Nuevo", and the server time before the page loads.
--   2. mark_feed_seen: after the page loaded, records that server time.
-- seen_at only moves forward and never past the current time.
drop function if exists public.mark_feed_seen(uuid);

create or replace function public.get_feed_visit(p_student_id uuid)
returns table (previous_visit timestamptz, load_started_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.student_family_links l
    where l.student_id = p_student_id and l.user_id = auth.uid()
  ) then
    raise exception 'Student not linked' using errcode = '42501';
  end if;

  return query
  select (
    select f.seen_at from public.family_feed_seen f
    where f.student_id = p_student_id and f.user_id = auth.uid()
  ), clock_timestamp();
end;
$$;

create or replace function public.mark_feed_seen(p_student_id uuid, p_seen_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.student_family_links l
    where l.student_id = p_student_id and l.user_id = auth.uid()
  ) then
    raise exception 'Student not linked' using errcode = '42501';
  end if;
  if p_seen_at is null then
    raise exception 'Invalid time' using errcode = '22023';
  end if;

  insert into public.family_feed_seen (student_id, user_id, seen_at)
  values (p_student_id, auth.uid(), least(p_seen_at, now()))
  on conflict (student_id, user_id) do update
    set seen_at = greatest(public.family_feed_seen.seen_at, excluded.seen_at);
end;
$$;

-- Number of new items per linked student since the feed was last opened.
create or replace function public.list_my_feed_news()
returns table (student_id uuid, new_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select l.student_id,
    (
      (select count(*) from public.evaluations e
        where e.academy_id = l.academy_id and e.student_id = l.student_id and e.is_published
          and (f.seen_at is null or e.published_at > f.seen_at))
      + (select count(*) from public.student_notes n
        where n.academy_id = l.academy_id and n.student_id = l.student_id and n.shared_with_family
          and (f.seen_at is null or n.shared_at > f.seen_at))
      + (select count(*) from public.student_videos v
        where v.academy_id = l.academy_id and v.student_id = l.student_id
          and (f.seen_at is null or v.created_at > f.seen_at))
    )::integer
  from public.student_family_links l
  left join public.family_feed_seen f on f.student_id = l.student_id and f.user_id = l.user_id
  where l.user_id = auth.uid();
$$;

revoke all on function public.get_feed_visit(uuid) from public, anon;
revoke all on function public.mark_feed_seen(uuid, timestamptz) from public, anon;
revoke all on function public.list_my_feed_news() from public, anon;
grant execute on function public.get_feed_visit(uuid) to authenticated;
grant execute on function public.mark_feed_seen(uuid, timestamptz) to authenticated;
grant execute on function public.list_my_feed_news() to authenticated;
