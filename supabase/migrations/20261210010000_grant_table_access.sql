-- Explicit table privileges for the Data API.
-- Newer Supabase projects no longer grant anon/authenticated access to new
-- public tables by default, so every table must be granted explicitly.
-- RLS policies still decide which rows each user can see.

grant select on public.academies to authenticated;
grant select on public.memberships to authenticated;

-- Used by the storage policies on "academy-logos".
revoke execute on function public.academy_id_from_storage_path(text) from public, anon;
grant execute on function public.academy_id_from_storage_path(text) to authenticated;
