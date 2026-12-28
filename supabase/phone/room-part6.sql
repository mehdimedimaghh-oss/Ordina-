create or replace function public.guest_order_status(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('status', r.status, 'reason', r.reason, 'total', r.total, 'roomFee', r.room_fee, 'items', r.items,
                            'room', r.room_no, 'client', r.client, 'at', r.created_at, 'decidedAt', r.decided_at,
                            'eta', r.eta_min, 'now', now())
  from public.room_requests r where r.uid = p_uid and r.created_at > now() - interval '2 days'
$$;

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
