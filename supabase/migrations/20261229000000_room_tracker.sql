-- Room orders, part 2: the waiter gives an arrival time when confirming → the guest sees a live tracker.
-- Guests can also use the QR menu in French, Spanish, German and Russian.
-- Safe to run more than once. Nothing is deleted: only one column is added and 3 functions are updated.

alter table public.room_requests add column if not exists eta_min int;

-- the languages of the QR menu
create or replace function public.room_lang(p text) returns text
language sql immutable set search_path = public as $$
  select case when p in ('it', 'en', 'fr', 'es', 'de', 'ru') then p else 'it' end
$$;

-- PUBLIC: send a request (same as before; only the language line changed)
create or replace function public.guest_order(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_room text := upper(trim(coalesce(p->>'room', '')));
  v_bld text := case when p->>'building' in ('HCO', 'DEP') then p->>'building' else '' end;
  v_client text := trim(regexp_replace(coalesce(p->>'client', ''), '\s+', ' ', 'g'));
  v_phone text := left(trim(coalesce(p->>'phone', '')), 30);
  v_note text := left(trim(coalesce(p->>'note', '')), 300);
  v_lang text := public.room_lang(p->>'lang');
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

-- PUBLIC: the answer for one request, now with the arrival time
create or replace function public.guest_order_status(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('status', r.status, 'reason', r.reason, 'total', r.total, 'roomFee', r.room_fee, 'items', r.items,
                            'room', r.room_no, 'client', r.client, 'at', r.created_at, 'decidedAt', r.decided_at,
                            'eta', r.eta_min, 'now', now())
  from public.room_requests r where r.uid = p_uid and r.created_at > now() - interval '2 days'
$$;

-- WAITER: confirm, with the arrival time in minutes (the old version without the time is replaced)
drop function if exists public.room_request_confirm(bigint, uuid);
create or replace function public.room_request_confirm(p_id bigint, p_token uuid default null, p_eta int default null) returns jsonb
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
                      || case when r.note <> '' then ' · ' || r.note else '' end
                      || case when p_eta between 5 and 120 then ' · ⏱ ' || p_eta || ' min' else '' end),
         'items', (select coalesce(jsonb_agg(jsonb_build_object('id', x->>'id', 'it', x->>'it', 'sec', x->>'sec', 'qty', (x->>'qty')::int,
                                                                  'p', (x->>'p')::numeric, 'note', x->>'note')), '[]')
                   from jsonb_array_elements(r.items) x));
  v_id := public.insert_order(o, w.id, v_name, 'room');
  for l in select * from jsonb_array_elements(r.items) loop
    perform public.stock_move(l->>'id', -((l->>'qty')::int));
  end loop;
  update public.room_requests set status = 'confirmed', decided_at = now(), decided_by = v_name, order_id = v_id,
         eta_min = case when p_eta between 5 and 120 then p_eta else null end where id = r.id;
  perform public.audit('room_confirm', 'order', v_id::text, jsonb_build_object('room', r.room_no, 'client', r.client, 'total', r.total), v_name);
  if to_regprocedure('public.sheet_notify(bigint,text)') is not null then
    execute 'select public.sheet_notify($1, $2)' using v_id, 'sent';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

revoke all on function public.room_lang(text) from public;
grant execute on function public.room_lang(text) to anon, authenticated;
revoke all on function public.guest_order(jsonb), public.guest_order_status(uuid) from public;
revoke all on function public.room_request_confirm(bigint, uuid, int) from public, anon;
grant execute on function public.guest_order(jsonb), public.guest_order_status(uuid) to anon, authenticated;
grant execute on function public.room_request_confirm(bigint, uuid, int) to authenticated;
notify pgrst, 'reload schema';
