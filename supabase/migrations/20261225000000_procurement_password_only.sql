-- Procurement: the listed login gets in with its password alone (no authenticator code).
-- Everyone else stays locked out by the same row level security.
-- To ask for the code again, add back: and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
create or replace function procurement.is_buyer() returns boolean
language sql stable security definer set search_path = '' as $$
  select procurement.is_listed()
$$;
