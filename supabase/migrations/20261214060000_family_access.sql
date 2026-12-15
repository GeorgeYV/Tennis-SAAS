-- Module 4 (family portal), part 1: family accounts.
-- Staff generate a one-time code on a student's page. A parent (or the
-- student) signs up and redeems it, which gives them a "player" membership
-- in the academy and links their account to that student. One family
-- account can be linked to several students of the same academy.
-- Families still cannot read any academy data here; later migrations open
-- only the rows of their linked students.

-- ---------------------------------------------------------------------------
-- Access codes, one per student invitation
-- ---------------------------------------------------------------------------
create table public.student_access_codes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null,
  student_id uuid not null,
  -- Same format as academy_invitations: 12 random hex characters (48 bits).
  code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    check (code ~ '^[0-9A-F]{12}$'),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz,
  foreign key (academy_id, student_id) references public.students (academy_id, id) on delete cascade
);

create index student_access_codes_student_idx on public.student_access_codes (academy_id, student_id);

alter table public.student_access_codes enable row level security;

-- Owners and coaches see pending codes, create them for active students and
-- revoke unused ones. Redeeming only goes through join_with_code().
create policy "Staff read pending student codes"
  on public.student_access_codes for select
  to authenticated
  using (
    used_at is null
    and expires_at > now()
    and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  );

create policy "Staff create student codes"
  on public.student_access_codes for insert
  to authenticated
  with check (
    public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
    and exists (
      select 1 from public.students s
      where s.academy_id = student_access_codes.academy_id
        and s.id = student_access_codes.student_id
        and s.is_active
    )
  );

create policy "Staff revoke unused student codes"
  on public.student_access_codes for delete
  to authenticated
  using (
    used_at is null
    and public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  );

-- Clients only choose the academy and student; the rest is set by defaults
-- or by join_with_code().
revoke all on public.student_access_codes from anon, authenticated;
grant select, delete on public.student_access_codes to authenticated;
grant insert (academy_id, student_id) on public.student_access_codes to authenticated;

-- Coach and student codes share one input in the app, so a code must never
-- exist in both tables. Both tables draw a fresh code while the generated
-- one is already used by the other table (48-bit codes, so this is rare).
create or replace function public.ensure_code_not_shared()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  loop
    -- Two inserts of the same candidate at once wait here, so the second
    -- one sees the first one's committed row and draws a new code.
    perform pg_advisory_xact_lock(hashtext('access_code:' || new.code));
    exit when not exists (select 1 from public.academy_invitations i where i.code = new.code and tg_table_name <> 'academy_invitations')
      and not exists (select 1 from public.student_access_codes c where c.code = new.code and tg_table_name <> 'student_access_codes');
    new.code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  end loop;
  return new;
end;
$$;

revoke execute on function public.ensure_code_not_shared() from public, anon, authenticated;

drop trigger if exists student_access_codes_ensure_code_not_shared on public.student_access_codes;
create trigger student_access_codes_ensure_code_not_shared
  before insert on public.student_access_codes
  for each row execute function public.ensure_code_not_shared();

drop trigger if exists academy_invitations_ensure_code_not_shared on public.academy_invitations;
create trigger academy_invitations_ensure_code_not_shared
  before insert on public.academy_invitations
  for each row execute function public.ensure_code_not_shared();

-- ---------------------------------------------------------------------------
-- Family links: which accounts can follow which students
-- ---------------------------------------------------------------------------
create table public.student_family_links (
  academy_id uuid not null,
  student_id uuid not null,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (student_id, user_id),
  foreign key (academy_id, student_id) references public.students (academy_id, id) on delete cascade,
  -- Removing the account from the academy removes its links too.
  foreign key (academy_id, user_id) references public.memberships (academy_id, user_id) on delete cascade
);

create index student_family_links_user_idx on public.student_family_links (user_id);
create index student_family_links_academy_student_idx on public.student_family_links (academy_id, student_id);

alter table public.student_family_links enable row level security;

-- Families see their own links; owners and coaches see the academy's links
-- and can remove them. Links are only created by join_with_code().
create policy "Families read own links; staff read academy links"
  on public.student_family_links for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  );

create policy "Staff remove family links"
  on public.student_family_links for delete
  to authenticated
  using (public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[]));

revoke all on public.student_family_links from anon, authenticated;
grant select, delete on public.student_family_links to authenticated;

-- When a family account loses its last linked student, it leaves the
-- academy too, so no account keeps a membership it cannot use.
-- Both triggers use the same per-user lock as join_with_code(), so two
-- removals, or a removal and a redemption, for one account run one after
-- the other and the check always sees the other one's committed result.
-- The lock is taken BEFORE the row is deleted, in the same order as
-- join_with_code() (lock first, then the link row), so the two cannot
-- wait on each other.
create or replace function public.student_family_links_lock_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('academy_membership:' || old.user_id::text));
  return old;
end;
$$;

create or replace function public.student_family_links_drop_empty_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.student_family_links l
    where l.academy_id = old.academy_id and l.user_id = old.user_id
  ) then
    delete from public.memberships m
    where m.academy_id = old.academy_id
      and m.user_id = old.user_id
      and m.role = 'player';
  end if;
  return null;
end;
$$;

revoke execute on function public.student_family_links_lock_account() from public, anon, authenticated;
revoke execute on function public.student_family_links_drop_empty_membership() from public, anon, authenticated;

drop trigger if exists student_family_links_lock_account on public.student_family_links;
create trigger student_family_links_lock_account
  before delete on public.student_family_links
  for each row execute function public.student_family_links_lock_account();

drop trigger if exists student_family_links_drop_empty_membership on public.student_family_links;
create trigger student_family_links_drop_empty_membership
  after delete on public.student_family_links
  for each row execute function public.student_family_links_drop_empty_membership();

-- ---------------------------------------------------------------------------
-- join_with_code: one entry point for every code typed in the app.
--  * A coach invitation code is passed on to accept_invitation().
--  * A student code makes the caller a "player" of that academy (if they are
--    not in one yet) and links them to the student. A family account that
--    is already in the same academy can redeem more codes for siblings.
-- Every invalid code gets the same message so codes cannot be probed.
-- ---------------------------------------------------------------------------
create or replace function public.join_with_code(p_code text, p_display_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_name text := btrim(coalesce(p_display_name, ''));
  v_membership public.memberships;
  v_access public.student_access_codes;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Only a pending coach invitation is passed on; a used or expired one falls
  -- through to the student path and gets the same "invalid" answer.
  if exists (
    select 1 from public.academy_invitations i
    where i.code = v_code and i.used_at is null and i.expires_at > now()
  ) then
    return public.accept_invitation(v_code, v_name);
  end if;

  -- Same per-user lock as create_academy() and accept_invitation().
  perform pg_advisory_xact_lock(hashtext('academy_membership:' || v_user_id::text));

  select * into v_membership
  from public.memberships m
  where m.user_id = v_user_id
  order by m.created_at
  limit 1;

  if found and v_membership.role <> 'player' then
    raise exception 'Already in an academy' using errcode = '23505';
  end if;

  select c.* into v_access
  from public.student_access_codes c
  join public.students s on s.academy_id = c.academy_id and s.id = c.student_id
  where c.code = v_code
    and c.used_at is null
    and c.expires_at > now()
    and s.is_active
  for update of c;

  if not found then
    raise exception 'Invalid or expired invitation' using errcode = '22023';
  end if;

  if v_membership.id is null then
    if char_length(v_name) not between 2 and 80 then
      raise exception 'Invalid display name' using errcode = '22023';
    end if;
    insert into public.memberships (academy_id, user_id, role, display_name)
    values (v_access.academy_id, v_user_id, 'player', v_name);
  elsif v_membership.academy_id <> v_access.academy_id then
    raise exception 'Already in an academy' using errcode = '23505';
  end if;

  insert into public.student_family_links (academy_id, student_id, user_id)
  values (v_access.academy_id, v_access.student_id, v_user_id)
  on conflict do nothing;

  if not found then
    raise exception 'Student already linked' using errcode = '23505';
  end if;

  update public.student_access_codes
  set used_by = v_user_id, used_at = now()
  where id = v_access.id;

  return v_access.academy_id;
end;
$$;

revoke execute on function public.join_with_code(text, text) from public, anon;
grant execute on function public.join_with_code(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- list_my_students: the students linked to the signed-in account.
-- Families do not read the students table itself, which also holds staff
-- notes and contact data; this returns only what the portal shows.
-- ---------------------------------------------------------------------------
create function public.list_my_students()
returns table (id uuid, first_name text, last_name text, level text, is_active boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.first_name, s.last_name, s.level, s.is_active
  from public.student_family_links l
  join public.students s on s.academy_id = l.academy_id and s.id = l.student_id
  where l.user_id = auth.uid()
  order by s.first_name, s.last_name;
$$;

revoke execute on function public.list_my_students() from public, anon;
grant execute on function public.list_my_students() to authenticated;
