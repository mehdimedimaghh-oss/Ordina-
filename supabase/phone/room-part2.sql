-- PART 2 of 4 · room orders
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
  if not public.room_open() and not v_test then raise exception 'closed' using errcode = 'P0001'; end if;
  if v_room !~ '^[A-Z0-9-]{1,6}$' then raise exception 'bad_room' using errcode = 'P0001'; end if;
  if length(v_client) < 2 or length(v_client) > 60 then raise exception 'bad_name' using errcode = 'P0001'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then raise exception 'empty' using errcode = 'P0001'; end if;
  if jsonb_array_length(p->'items') > 30 then raise exception 'too_many' using errcode = 'P0001'; end if;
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
