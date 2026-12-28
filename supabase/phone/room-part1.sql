-- PART 1 of 4 · room orders
create table if not exists public.room_requests (
  id           bigint generated always as identity primary key,
  uid          uuid not null default gen_random_uuid() unique,
  created_at   timestamptz not null default now(),
  room_no      text not null,
  building     text not null default '' check (building in ('', 'HCO', 'DEP')),
  client       text not null,
  phone        text not null default '',
  note         text not null default '',
  lang         text not null default 'it',
  items        jsonb not null,
  room_fee     numeric(8,2) not null default 0,
  total        numeric(10,2) not null,
  status       text not null default 'new' check (status in ('new', 'confirmed', 'declined')),
  decided_at   timestamptz,
  decided_by   text not null default '',
  reason       text not null default '',
  order_id     bigint references public.orders(id) on delete set null,
  test         boolean not null default false
);
alter table public.room_requests add column if not exists test boolean not null default false;
create index if not exists room_requests_new on public.room_requests(created_at) where status = 'new';
alter table public.room_requests enable row level security;
drop policy if exists "staff reads room requests" on public.room_requests;
create policy "staff reads room requests" on public.room_requests for select to authenticated using (public.is_staff());
revoke all on public.room_requests from anon;
insert into public.settings(key, value) values ('room_hours', '{"from":"17:00","to":"01:00"}'), ('room_orders_live', 'false')
on conflict (key) do nothing;
create or replace function public.room_live() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::boolean from public.settings where key = 'room_orders_live'), false)
$$;
create or replace function public.room_open() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare h jsonb; f time; t time; n time := (now() at time zone 'Europe/Rome')::time;
begin
  select value into h from public.settings where key = 'room_hours';
  f := coalesce((h->>'from')::time, '17:00'); t := coalesce((h->>'to')::time, '01:00');
  if f <= t then return n >= f and n < t; end if;
  return n >= f or n < t;
end $$;
create or replace function public.room_menu_rows() returns table(id text, section text, name_it text, name_en text, price numeric, sort int, sold_out boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.section, m.name_it, m.name_en, m.price, m.sort,
         coalesce((select s.remaining <= 0 from public.stock s where s.item_id = coalesce(nullif(m.stock_id, ''), m.id)), false)
  from public.menu_items m
  where not m.hidden and m.price > 0
    and lower(m.name_it) !~ 'su[ -]?misura'
    and lower(m.name_it) !~ '^shots?$'
    and not (lower(m.name_it) ~ '\mshots?\M' and lower(m.name_it) ~ 'qualsiasi|a scelta')
$$;
revoke all on function public.room_menu_rows() from public, anon, authenticated;
