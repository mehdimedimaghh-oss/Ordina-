-- =====================================================================
-- Step 14 — Guests order to their room from the QR menu (one time)
--
--   · A guest opens the QR menu, taps "Order to your room", chooses dishes
--     and sends a REQUEST (room, name, dishes). Only from 17:00 to 01:00
--     (Rome time). Prices are taken from the menu here, never from the phone.
--   · Every waiter's device rings loudly with the request.
--   · The waiter taps "Confirm": the request becomes a normal order
--     (table 0 = room, + room service) → reception sees it with day, date and
--     total, to charge at check-out. Or "Decline" (e.g. sold out).
--   · The guest sees the answer on the phone.
--
-- OFF for guests until you switch it on (test first with the secret link …/rooftop/?room=101&prova=1):
--   switch ON :  update settings set value = 'true'  where key = 'room_orders_live';
--   switch OFF:  update settings set value = 'false' where key = 'room_orders_live';
--
-- Safe to run on the live database: it only ADDS a table and functions.
-- Orders, menu, prices and stock are not changed.
-- =====================================================================

create table if not exists public.room_requests (
  id           bigint generated always as identity primary key,
  uid          uuid not null default gen_random_uuid() unique,   -- the guest's receipt code (to see the answer)
  created_at   timestamptz not null default now(),
  room_no      text not null,
  building     text not null default '' check (building in ('', 'HCO', 'DEP')),
  client       text not null,
  phone        text not null default '',
  note         text not null default '',
  lang         text not null default 'it',
  items        jsonb not null,               -- [{id, it, en, sec, qty, p, note}]
  room_fee     numeric(8,2) not null default 0,
  total        numeric(10,2) not null,
  status       text not null default 'new' check (status in ('new', 'confirmed', 'declined')),
  decided_at   timestamptz,
  decided_by   text not null default '',
  reason       text not null default '',
  order_id     bigint references public.orders(id) on delete set null,
  test         boolean not null default false   -- sent with the secret test link
);
alter table public.room_requests add column if not exists test boolean not null default false;
create index if not exists room_requests_new on public.room_requests(created_at) where status = 'new';

alter table public.room_requests enable row level security;
drop policy if exists "staff reads room requests" on public.room_requests;
create policy "staff reads room requests" on public.room_requests for select to authenticated using (public.is_staff());
revoke all on public.room_requests from anon;

-- opening hours for room orders: settings 'room_hours' = {"from":"17:00","to":"01:00"} (Rome time)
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
  return n >= f or n < t;   -- past midnight (17:00 → 01:00)
end $$;

-- the dishes a guest can order (custom drinks that need a recipe are left out)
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

-- PUBLIC (no login): the menu with prices, the room fee and whether it is open now
create or replace function public.guest_menu() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'open', public.room_open(),
    'live', public.room_live(),
    'hours', coalesce((select value from public.settings where key = 'room_hours'), '{"from":"17:00","to":"01:00"}'),
    'roomFee', coalesce((select (value #>> '{}')::numeric from public.settings where key = 'room_fee'), 10),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'sec', r.section, 'it', r.name_it, 'en', r.name_en,
                                                           'p', r.price, 'out', r.sold_out) order by r.section, r.sort, r.name_it)
                       from public.room_menu_rows() r), '[]'))
$$;

-- PUBLIC (no login): send a request. Returns the receipt code and the total.
create or replace function public.guest_order(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_room text := upper(trim(coalesce(p->>'room', '')));
  v_bld text := case when p->>'building' in ('HCO', 'DEP') then p->>'building' else '' end;
  v_client text := trim(regexp_replace(coalesce(p->>'client', ''), '\s+', ' ', 'g'));
  v_phone text := left(trim(coalesce(p->>'phone', '')), 30);
  v_note text := left(trim(coalesce(p->>'note', '')), 300);
  v_lang text := case when p->>'lang' = 'en' then 'en' else 'it' end;
  v_test boolean := coalesce(p->>'test', '') = 'true';
  v_items jsonb := '[]'; v_total numeric := 0; v_fee numeric; v_n int := 0;
  l jsonb; r record; q int; v_uid uuid;
begin
  if not public.room_live() and not v_test then raise exception 'off' using errcode = 'P0001'; end if;
  if not public.room_open() and not v_test then raise exception 'closed' using errcode = 'P0001'; end if;   -- a test works at any hour
  if v_room !~ '^[A-Z0-9-]{1,6}$' then raise exception 'bad_room' using errcode = 'P0001'; end if;
  if length(v_client) < 2 or length(v_client) > 60 then raise exception 'bad_name' using errcode = 'P0001'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then raise exception 'empty' using errcode = 'P0001'; end if;
  if jsonb_array_length(p->'items') > 30 then raise exception 'too_many' using errcode = 'P0001'; end if;

  -- protection against pranks / mistakes
  if (select count(*) from public.room_requests where status = 'new' and room_no = v_room and created_at > now() - interval '3 hours') >= 2
     or (select count(*) from public.room_requests where room_no = v_room and created_at > now() - interval '1 hour') >= 6 then
    raise exception 'wait' using errcode = 'P0001';
  end if;
  if (select count(*) from public.room_requests where created_at > now() - interval '10 minutes') >= 25 then
    raise exception 'busy' using errcode = 'P0001';
  end if;

  for l in select * from jsonb_array_elements(p->'items') loop
    q := case when coalesce(l->>'qty', '') ~ '^[0-9]{1,2}$' then (l->>'qty')::int else 0 end;
    if q < 1 or q > 20 then raise exception 'bad_qty' using errcode = 'P0001'; end if;
    select * into r from public.room_menu_rows() m where m.id = l->>'id';
    if not found then raise exception 'gone' using errcode = 'P0001'; end if;
    if r.sold_out then raise exception 'sold_out:%', r.name_it using errcode = 'P0001'; end if;
    v_n := v_n + q;
    v_total := v_total + q * r.price;
    v_items := v_items || jsonb_build_array(jsonb_build_object('id', r.id, 'it', r.name_it, 'en', r.name_en, 'sec', r.section,
      'qty', q, 'p', r.price, 'note', left(trim(coalesce(l->>'note', '')), 120)));
  end loop;
  if v_n > 40 then raise exception 'too_many' using errcode = 'P0001'; end if;

  v_fee := coalesce((select (value #>> '{}')::numeric from public.settings where key = 'room_fee'), 10);
  insert into public.room_requests(room_no, building, client, phone, note, lang, items, room_fee, total, test)
  values (v_room, v_bld, v_client, v_phone, v_note, v_lang, v_items, v_fee, v_total + v_fee, v_test)
  returning uid into v_uid;
  return jsonb_build_object('ok', true, 'uid', v_uid, 'total', v_total + v_fee, 'roomFee', v_fee);
end $$;

-- PUBLIC (no login): the answer for one request (only with its receipt code)
create or replace function public.guest_order_status(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('status', r.status, 'reason', r.reason, 'total', r.total, 'roomFee', r.room_fee, 'items', r.items,
                            'room', r.room_no, 'client', r.client, 'at', r.created_at, 'decidedAt', r.decided_at)
  from public.room_requests r where r.uid = p_uid and r.created_at > now() - interval '2 days'
$$;

-- WAITER: confirm → it becomes a normal order (table 0 = room) that reception charges at check-out
create or replace function public.room_request_confirm(p_id bigint, p_token uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.room_requests; w public.waiters; v_name text; v_id bigint; o jsonb; l jsonb;
begin
  perform public.require_staff();
  select * into r from public.room_requests where id = p_id for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status <> 'new' then return jsonb_build_object('ok', false, 'status', r.status, 'by', r.decided_by); end if;
  w := public.waiter_of(p_token);
  v_name := coalesce(w.name, case when public.is_owner() then 'Owner' else '' end);
  o := jsonb_build_object('uid', 'room-' || r.uid, 'table', 0, 'client', r.client, 'roomNo', r.room_no, 'building', r.building,
         'roomService', true, 'roomFee', r.room_fee, 'closedAt', extract(epoch from now()) * 1000,
         'note', trim(case when r.test then '🧪 PROVA (da cancellare) · ' else '' end || 'Ordine dalla camera (QR)' || case when r.phone <> '' then ' · Tel ' || r.phone else '' end
                      || case when r.note <> '' then ' · ' || r.note else '' end),
         'items', (select coalesce(jsonb_agg(jsonb_build_object('id', x->>'id', 'it', x->>'it', 'sec', x->>'sec', 'qty', (x->>'qty')::int,
                                                                  'p', (x->>'p')::numeric, 'note', x->>'note')), '[]')
                   from jsonb_array_elements(r.items) x));
  v_id := public.insert_order(o, w.id, v_name, 'room');
  for l in select * from jsonb_array_elements(r.items) loop
    perform public.stock_move(l->>'id', -((l->>'qty')::int));
  end loop;
  update public.room_requests set status = 'confirmed', decided_at = now(), decided_by = v_name, order_id = v_id where id = r.id;
  perform public.audit('room_confirm', 'order', v_id::text, jsonb_build_object('room', r.room_no, 'client', r.client, 'total', r.total), v_name);
  if to_regprocedure('public.sheet_notify(bigint,text)') is not null then
    execute 'select public.sheet_notify($1, $2)' using v_id, 'sent';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- WAITER: decline (e.g. "sold out", "kitchen closed") — the guest sees the reason
create or replace function public.room_request_decline(p_id bigint, p_reason text default '', p_token uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.room_requests; w public.waiters; v_name text;
begin
  perform public.require_staff();
  select * into r from public.room_requests where id = p_id for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status <> 'new' then return jsonb_build_object('ok', false, 'status', r.status, 'by', r.decided_by); end if;
  w := public.waiter_of(p_token);
  v_name := coalesce(w.name, case when public.is_owner() then 'Owner' else '' end);
  update public.room_requests set status = 'declined', decided_at = now(), decided_by = v_name, reason = left(trim(coalesce(p_reason, '')), 200)
  where id = r.id;
  perform public.audit('room_decline', 'room_request', r.id::text, jsonb_build_object('room', r.room_no, 'client', r.client, 'total', r.total, 'reason', p_reason), v_name);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.room_open(), public.room_live() from public;
revoke all on function public.guest_menu(), public.guest_order(jsonb), public.guest_order_status(uuid) from public;
revoke all on function public.room_request_confirm(bigint, uuid), public.room_request_decline(bigint, text, uuid) from public, anon;
grant execute on function public.room_open(), public.room_live(), public.guest_menu(), public.guest_order(jsonb), public.guest_order_status(uuid) to anon, authenticated;
grant execute on function public.room_request_confirm(bigint, uuid), public.room_request_decline(bigint, text, uuid) to authenticated;

-- live: waiters' devices ring as soon as a request arrives
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.room_requests; exception when duplicate_object then null; end;
  end if;
end $$;
