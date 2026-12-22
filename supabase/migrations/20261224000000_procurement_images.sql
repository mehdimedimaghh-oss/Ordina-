-- Procurement: one small photo per product, readable only by the buyer (same rule as every procurement table).
-- Run once in Supabase → SQL Editor, after the foundation file. Safe to run again.
begin;
create table if not exists procurement.product_images (
  product_id uuid primary key references procurement.products(id) on delete cascade,
  image      text not null check (length(image) < 200000 and image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'),
  updated_at timestamptz not null default now()
);
alter table procurement.product_images enable row level security;
revoke all on procurement.product_images from public, anon, authenticated;
drop policy if exists buyer_only on procurement.product_images;
create policy buyer_only on procurement.product_images for all to authenticated
  using ((select procurement.is_buyer())) with check ((select procurement.is_buyer()));
grant select, insert, update, delete on procurement.product_images to authenticated;
commit;
