-- PART 4 of 4 · room orders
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
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.room_requests; exception when duplicate_object then null; end;
  end if;
end $$;
