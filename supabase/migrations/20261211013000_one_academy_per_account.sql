-- One academy per account for now: the app only opens a user's first
-- academy, so a second membership would grant access the user cannot use.
-- create_academy() and accept_invitation() take the same per-user lock and
-- refuse to add a membership when the account already has one.
-- Replaces both functions from earlier migrations.

create or replace function public.accept_invitation(p_code text, p_display_name text)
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

  -- One academy per account for now (the app only opens the first one).
  -- The per-user lock makes two redemptions at once run one after the other,
  -- so the second one sees the first membership and is rejected.
  perform pg_advisory_xact_lock(hashtext('academy_membership:' || v_user_id::text));
  if exists (select 1 from public.memberships m where m.user_id = v_user_id) then
    raise exception 'Already in an academy' using errcode = '23505';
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

-- Privileges are kept by "create or replace", restated here for clarity.
revoke execute on function public.accept_invitation(text, text) from public, anon;
grant execute on function public.accept_invitation(text, text) to authenticated;

create or replace function public.create_academy(p_name text, p_primary_color text default '#1f7a4d')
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

  -- Same lock as accept_invitation(), so the two cannot both succeed.
  perform pg_advisory_xact_lock(hashtext('academy_membership:' || v_user_id::text));
  if exists (select 1 from public.memberships m where m.user_id = v_user_id) then
    raise exception 'Already in an academy' using errcode = '23505';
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
