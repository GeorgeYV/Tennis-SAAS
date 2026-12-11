-- Module 1: coaches.
-- A browser app cannot create accounts for other people, so owners invite
-- coaches with a one-time code. The coach signs up on their own and redeems
-- the code with accept_invitation(), which adds them to the academy.

-- ---------------------------------------------------------------------------
-- Display name on memberships (coaches give it when joining). Shown in the
-- staff roster, since the app cannot read other users' emails.
-- ---------------------------------------------------------------------------
alter table public.memberships
  add column display_name text
    check (display_name is null or char_length(btrim(display_name)) between 2 and 80);

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
create table public.academy_invitations (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  -- 12 random hex characters (48 bits) from gen_random_uuid(), which uses a
  -- cryptographically secure generator. Shown to users as XXXX-XXXX-XXXX.
  code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    check (code ~ '^[0-9A-F]{12}$'),
  role public.academy_role not null default 'coach' check (role = 'coach'),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);

create index academy_invitations_academy_id_idx on public.academy_invitations (academy_id);

alter table public.academy_invitations enable row level security;

-- Only owners see, create and revoke (delete) their academy's invitations.
-- Redeeming goes through accept_invitation(), never through direct access.
-- Owners only see pending codes; expiry is checked with the database clock.
create policy "Owners read pending invitations"
  on public.academy_invitations for select
  to authenticated
  using (
    used_at is null
    and expires_at > now()
    and public.has_academy_role(academy_id, array['owner']::public.academy_role[])
  );

create policy "Owners create invitations"
  on public.academy_invitations for insert
  to authenticated
  with check (public.has_academy_role(academy_id, array['owner']::public.academy_role[]));

create policy "Owners revoke unused invitations"
  on public.academy_invitations for delete
  to authenticated
  using (
    used_at is null
    and public.has_academy_role(academy_id, array['owner']::public.academy_role[])
  );

-- Explicit privileges. Clients only choose the academy; code, role, expiry
-- and usage are set by defaults or by accept_invitation().
revoke all on public.academy_invitations from anon, authenticated;
grant select, delete on public.academy_invitations to authenticated;
grant insert (academy_id) on public.academy_invitations to authenticated;

-- ---------------------------------------------------------------------------
-- Owners can remove coaches from their academy (never owners or players here).
-- ---------------------------------------------------------------------------
create policy "Owners remove coaches"
  on public.memberships for delete
  to authenticated
  using (
    role = 'coach'
    and public.has_academy_role(academy_id, array['owner']::public.academy_role[])
  );

grant delete on public.memberships to authenticated;

-- ---------------------------------------------------------------------------
-- accept_invitation: redeems a code for the signed-in user. Locks the row so
-- a code can only be used once, and returns the academy id.
-- Every failure returns the same message so codes cannot be probed.
-- ---------------------------------------------------------------------------
create function public.accept_invitation(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_name text := btrim(coalesce(p_display_name, ''));
  v_invitation public.academy_invitations;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if char_length(v_name) not between 2 and 80 then
    raise exception 'Invalid display name' using errcode = '22023';
  end if;

  select * into v_invitation
  from public.academy_invitations i
  where i.code = v_code
    and i.used_at is null
    and i.expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid or expired invitation' using errcode = '22023';
  end if;

  -- "on conflict" also covers two redemptions by the same user at once.
  insert into public.memberships (academy_id, user_id, role, display_name)
  values (v_invitation.academy_id, v_user_id, v_invitation.role, v_name)
  on conflict (academy_id, user_id) do nothing;

  if not found then
    raise exception 'Already a member of this academy' using errcode = '23505';
  end if;

  update public.academy_invitations
  set used_by = v_user_id, used_at = now()
  where id = v_invitation.id;

  return v_invitation.academy_id;
end;
$$;

revoke execute on function public.accept_invitation(text, text) from public, anon;
grant execute on function public.accept_invitation(text, text) to authenticated;
