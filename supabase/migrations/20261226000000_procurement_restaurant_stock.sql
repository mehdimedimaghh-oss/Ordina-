-- Procurement reads the restaurant's Scorte (public.stock). Read only; the listed login only.
-- Nothing in the existing tables or their permissions changes.
create or replace function procurement.restaurant_stock() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform procurement.require_buyer();
  return jsonb_build_object(
    'alert', coalesce((select (value #>> '{}')::int from public.settings where key = 'stock_alert'), 2),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', s.item_id, 'name', m.name_it, 'left', greatest(0, s.remaining)) order by m.name_it)
                         from public.stock s join public.menu_items m on m.id = s.item_id), '[]'::jsonb));
end $$;
revoke all on function procurement.restaurant_stock() from public, anon;
grant execute on function procurement.restaurant_stock() to authenticated;
