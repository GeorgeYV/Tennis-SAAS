-- Module 1 (core): academies, memberships, role helpers and RLS.
-- Every row of tenant data is keyed on academy_id. Access is decided by
-- the memberships table, which links an auth user to an academy with a role.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.academy_role as enum ('owner', 'coach', 'player');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.academies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  -- Path inside the "academy-logos" storage bucket; must live in this academy's folder.
  logo_path text check (logo_path is null or logo_path like id::text || '/%'),
  primary_color text not null default '#1f7a4d'
    check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.academy_role not null,
  created_at timestamptz not null default now(),
  unique (academy_id, user_id)
);

create index memberships_user_id_idx on public.memberships (user_id);

-- ---------------------------------------------------------------------------
-- RLS helpers
-- SECURITY DEFINER so policies on memberships can call them without
-- recursing into their own RLS. They only ever look at auth.uid().
-- ---------------------------------------------------------------------------
create function public.is_academy_member(p_academy_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.academy_id = p_academy_id
      and m.user_id = auth.uid()
  );
$$;

create function public.has_academy_role(p_academy_id uuid, p_roles public.academy_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.academy_id = p_academy_id
      and m.user_id = auth.uid()
      and m.role = any (p_roles)
  );
$$;

revoke execute on function public.is_academy_member(uuid) from public, anon;
revoke execute on function public.has_academy_role(uuid, public.academy_role[]) from public, anon;
grant execute on function public.is_academy_member(uuid) to authenticated;
grant execute on function public.has_academy_role(uuid, public.academy_role[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.academies enable row level security;
alter table public.memberships enable row level security;

-- Academies: members can read their academy; only owners can edit branding.
-- Inserts go through create_academy(); deletes are not allowed from the client.
create policy "Members can read their academy"
  on public.academies for select
  to authenticated
  using (public.is_academy_member(id));

create policy "Owners can update their academy"
  on public.academies for update
  to authenticated
  using (public.has_academy_role(id, array['owner']::public.academy_role[]))
  with check (public.has_academy_role(id, array['owner']::public.academy_role[]));

-- Only branding columns are editable by clients.
revoke insert, update, delete on public.academies from anon, authenticated;
grant update (name, logo_path, primary_color) on public.academies to authenticated;

-- Memberships: users see their own rows; owners and coaches see the academy roster.
-- No insert/update/delete policies yet: inviting staff/players is a later module.
create policy "Users read own memberships; staff read academy roster"
  on public.memberships for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.has_academy_role(academy_id, array['owner', 'coach']::public.academy_role[])
  );

revoke insert, update, delete on public.memberships from anon, authenticated;

-- ---------------------------------------------------------------------------
-- create_academy: creates an academy and makes the caller its owner,
-- atomically. This is the only way to create an academy from the client.
-- ---------------------------------------------------------------------------
create function public.create_academy(p_name text, p_primary_color text default '#1f7a4d')
returns public.academies
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_academy public.academies;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.academies (name, primary_color)
  values (btrim(p_name), coalesce(p_primary_color, '#1f7a4d'))
  returning * into v_academy;

  insert into public.memberships (academy_id, user_id, role)
  values (v_academy.id, v_user_id, 'owner');

  return v_academy;
end;
$$;

revoke execute on function public.create_academy(text, text) from public, anon;
grant execute on function public.create_academy(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: academy logos
-- Files live at "<academy_id>/<file>". Logos are public to read (shown in the
-- app header); only owners can upload, replace or delete their own logo.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'academy-logos',
  'academy-logos',
  true,
  2097152, -- 2 MB
  array['image/png', 'image/jpeg', 'image/webp']
);

-- Returns the academy id from the first folder of a storage path, or null if
-- it is not a valid uuid (avoids cast errors on unrelated objects).
create function public.academy_id_from_storage_path(p_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_folder text := split_part(p_name, '/', 1);
begin
  if v_folder ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return v_folder::uuid;
  end if;
  return null;
end;
$$;

create policy "Members can list their academy logos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'academy-logos'
    and public.is_academy_member(public.academy_id_from_storage_path(name))
  );

create policy "Owners can upload their academy logo"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'academy-logos'
    and public.has_academy_role(public.academy_id_from_storage_path(name), array['owner']::public.academy_role[])
  );

create policy "Owners can delete their academy logo"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'academy-logos'
    and public.has_academy_role(public.academy_id_from_storage_path(name), array['owner']::public.academy_role[])
  );
