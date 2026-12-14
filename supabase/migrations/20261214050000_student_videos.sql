-- Module 3: before/after video.
-- Owners and coaches upload short clips of a student (max 50 MB each) to a
-- private bucket and compare two of them side by side. Files live at
-- "<academy_id>/<student_id>/<video_id>.<ext>"; a row in student_videos
-- describes each file. Only the owner deletes videos. Players and parents
-- do not see videos yet.

-- ---------------------------------------------------------------------------
-- Storage bucket (private: files are only reachable through signed URLs).
-- Re-runnable: an existing bucket gets these settings again.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-videos',
  'student-videos',
  false,
  52428800, -- 50 MB
  array['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Returns the student id from the second folder of a storage path, or null if
-- it is not a valid uuid (avoids cast errors on unrelated objects).
create or replace function public.student_id_from_storage_path(p_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_folder text := split_part(p_name, '/', 2);
begin
  if v_folder ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return v_folder::uuid;
  end if;
  return null;
end;
$$;

drop policy if exists "Staff read student videos" on storage.objects;
create policy "Staff read student videos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-videos'
    and public.has_academy_role(public.academy_id_from_storage_path(name), array['owner', 'coach']::public.academy_role[])
  );

-- Uploads only into the folder of an active student of the user's academy.
drop policy if exists "Staff upload student videos" on storage.objects;
create policy "Staff upload student videos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'student-videos'
    and public.has_academy_role(public.academy_id_from_storage_path(name), array['owner', 'coach']::public.academy_role[])
    and exists (
      select 1 from public.students s
      where s.academy_id = public.academy_id_from_storage_path(name)
        and s.id = public.student_id_from_storage_path(name)
        and s.is_active
    )
  );

drop policy if exists "Owners delete student videos" on storage.objects;
create policy "Owners delete student videos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'student-videos'
    and public.has_academy_role(public.academy_id_from_storage_path(name), array['owner']::public.academy_role[])
  );

-- ---------------------------------------------------------------------------
-- Video records.
-- ---------------------------------------------------------------------------
create table public.student_videos (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  student_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  recorded_on date not null check (recorded_on between date '2000-01-01' and date '2100-12-31'),
  -- Must be this video's own file in this academy and student's folder.
  storage_path text not null unique check (
    storage_path ~ ('^' || academy_id::text || '/' || student_id::text || '/' || id::text || '\.(mp4|mov|webm|3gp)$')
  ),
  size_bytes bigint not null check (size_bytes between 1 and 52428800),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (academy_id, student_id) references public.students (academy_id, id)
);

create index student_videos_student_idx on public.student_videos (academy_id, student_id, recorded_on desc);

-- New videos only for active students (app users only; admins in the SQL
-- editor are not blocked).
create function public.student_videos_guard()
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

create trigger student_videos_guard
  before insert on public.student_videos
  for each row execute function public.student_videos_guard();

-- RLS: owners and coaches of the academy see and add videos; only the owner
-- deletes them.
alter table public.student_videos enable row level security;

create policy "Staff read videos" on public.student_videos for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff add videos" on public.student_videos for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Owners delete videos" on public.student_videos for delete to authenticated
  using (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));

-- Explicit privileges (this Supabase project does not grant them by default).
-- No update: to fix a video, upload it again. The client sends its own id so
-- a retried save cannot make a duplicate.
revoke all on public.student_videos from anon, authenticated;
grant select, delete on public.student_videos to authenticated;
grant insert (id, academy_id, student_id, title, recorded_on, storage_path, size_bytes)
  on public.student_videos to authenticated;
