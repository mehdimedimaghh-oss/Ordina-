-- Procurement: the last counted quantity of a product that the restaurant Scorte do not cover.
-- Readable and writable only by the buyer. Safe to run again.
create table if not exists procurement.stock_counts (
  product_id uuid primary key references procurement.products(id) on delete cascade,
  quantity   numeric not null check (quantity >= 0 and quantity < 100000),
  unit       text not null default '' check (length(unit) <= 20),
  counted_on date not null default current_date
);
alter table procurement.stock_counts enable row level security;
revoke all on procurement.stock_counts from public, anon, authenticated;
drop policy if exists buyer_only on procurement.stock_counts;
create policy buyer_only on procurement.stock_counts for all to authenticated
  using ((select procurement.is_buyer())) with check ((select procurement.is_buyer()));
grant select, insert, update, delete on procurement.stock_counts to authenticated;
