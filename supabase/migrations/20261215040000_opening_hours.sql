-- Module 5 / PR 19: academy opening hours, used to measure court occupancy.
-- One range for every day of the week (Monday to Sunday), in 30-minute steps.

alter table public.academies
  add column opens_at time not null default '07:00',
  add column closes_at time not null default '22:00',
  add constraint academies_opening_hours_check check (
    -- Before midnight: 24:00 is valid in Postgres but not in the time picker.
    closes_at > opens_at and closes_at < time '24:00'
    and extract(second from opens_at) = 0 and extract(minute from opens_at) in (0, 30)
    and extract(second from closes_at) = 0 and extract(minute from closes_at) in (0, 30)
  );

-- Owners edit them through the existing "Owners can update their academy"
-- RLS policy; members can already read the academy row.
grant update (opens_at, closes_at) on public.academies to authenticated;
