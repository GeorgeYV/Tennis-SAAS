-- Module 3: quick notes.
-- Short observations that owners and coaches write about a student, usually
-- right after a class (from the attendance screen). A note may point to the
-- class it was written in. Notes are not edited: the author deletes and
-- writes again; the owner can delete any note. Players and parents do not
-- see notes yet. The body is plain text, so a later voice-to-text feature
-- only has to fill it in.

create table public.student_notes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  student_id uuid not null,
  -- The class the note was written in, if any. Deleting the class keeps the
  -- note and only clears this link.
  session_id uuid,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Student and class must belong to the same academy as the note.
  foreign key (academy_id, student_id) references public.students (academy_id, id),
  foreign key (academy_id, session_id) references public.training_sessions (academy_id, id)
    on delete set null (session_id)
);

create index student_notes_student_idx on public.student_notes (academy_id, student_id, created_at desc);
create index student_notes_session_idx on public.student_notes (session_id);

-- RLS: owners and coaches of the academy read and write its notes.
-- The author may delete their own note; the owner may delete any.
alter table public.student_notes enable row level security;

create policy "Staff read notes" on public.student_notes for select to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Staff create notes" on public.student_notes for insert to authenticated
  with check (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));
create policy "Authors and owners delete notes" on public.student_notes for delete to authenticated
  using (
    public.has_academy_role(academy_id, array['owner']::public.academy_role[])
    or (created_by = auth.uid() and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]))
  );

-- Explicit privileges (this Supabase project does not grant them by default).
-- No update: notes are not edited. created_by is always set by the database.
-- The client may send its own id so a retried save cannot make a duplicate.
revoke all on public.student_notes from anon, authenticated;
grant select, delete on public.student_notes to authenticated;
grant insert (id, academy_id, student_id, session_id, body) on public.student_notes to authenticated;
