-- =====================================================================
--  PROCUREMENT (private module), part 1: access, suppliers, catalogue
--  Everything is in its own schema. Nothing in "public" is changed.
--  Only the ONE user written in procurement.access, after the second factor
--  (authenticator code), can read or write. Run once in Supabase → SQL Editor.
--  Safe to run again.
-- =====================================================================
begin;

create schema if not exists procurement;
revoke all on schema procurement from public, anon;
grant usage on schema procurement to authenticated;

-- ---------------------------------------------------------------------
-- 1. Who may come in: at most one user, written by hand in the SQL editor
-- ---------------------------------------------------------------------
create table if not exists procurement.access (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  singleton  boolean not null default true unique check (singleton),
  created_at timestamptz not null default now()
);

-- "is my login the listed one?" (used by the app to show the code screen; gives no data)
create or replace function procurement.is_listed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from procurement.access where user_id = (select auth.uid()))
$$;
-- the real gate: listed user AND second factor done in this session
create or replace function procurement.is_buyer() returns boolean
language sql stable security definer set search_path = '' as $$
  select procurement.is_listed() and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;
create or replace function procurement.require_buyer() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not procurement.is_buyer() then raise exception 'Not allowed' using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------
create table if not exists procurement.user_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 80),
  preferences  jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists procurement.audit_logs (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  user_id   uuid,
  action    text not null,
  entity    text not null,
  entity_id text,
  details   jsonb
);
create index if not exists audit_logs_at on procurement.audit_logs(at desc);

create table if not exists procurement.departments (
  code    text primary key check (code ~ '^[a-z_]+$'),
  name_it text not null,
  sort    int not null default 0
);

create table if not exists procurement.suppliers (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[a-z0-9_]+$'),
  name             text not null check (length(name) between 1 and 80),
  departments      text[] not null default '{}',          -- departments this supplier may serve
  ordering_enabled boolean not null default false,        -- false: track products, create no orders
  order_days       smallint[] not null default '{1,2,3,4,5,6}' check (order_days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  order_deadline   time not null default '14:30',
  notes            text not null default '' check (length(notes) <= 500),
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists procurement.supplier_contacts (
  id          uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references procurement.suppliers(id) on delete cascade,
  name        text not null default '' check (length(name) <= 80),
  whatsapp    text check (whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  email       text check (length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists supplier_contacts_supplier on procurement.supplier_contacts(supplier_id);

-- weekday 1 = Monday … 7 = Sunday. delivery_weekday empty = not confirmed yet.
create table if not exists procurement.supplier_delivery_schedules (
  id               uuid primary key default gen_random_uuid(),
  supplier_id      uuid not null references procurement.suppliers(id) on delete cascade,
  order_weekday    smallint check (order_weekday between 1 and 7),
  delivery_weekday smallint check (delivery_weekday between 1 and 7),
  exception_date   date,                                  -- a holiday or special day
  no_delivery      boolean not null default false,
  note             text not null default '' check (length(note) <= 200),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check ((order_weekday is null) <> (exception_date is null))
);
create unique index if not exists schedules_weekday on procurement.supplier_delivery_schedules(supplier_id, order_weekday) where order_weekday is not null;
create unique index if not exists schedules_date on procurement.supplier_delivery_schedules(supplier_id, exception_date) where exception_date is not null;

create table if not exists procurement.categories (
  id              uuid primary key default gen_random_uuid(),
  department_code text not null references procurement.departments(code),
  name_it         text not null check (length(name_it) between 1 and 80),
  sort            int not null default 0,
  unique (department_code, name_it)
);

create table if not exists procurement.storage_locations (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique check (length(name) between 1 and 80),
  sort  int not null default 0
);

-- unknown information stays empty (null): units, shelf life, location are never assumed
create table if not exists procurement.products (
  id              uuid primary key default gen_random_uuid(),
  name_it         text not null check (length(name_it) between 1 and 120),
  category_id     uuid not null references procurement.categories(id),
  brand           text not null default '' check (length(brand) <= 80),
  stock_unit      text check (stock_unit in ('litre','millilitre','kilogram','gram','piece','box','package','bottle','cassetto','pack')),
  track_expiry    boolean not null default false,
  shelf_life_days int check (shelf_life_days between 1 and 3650),
  location_id     uuid references procurement.storage_locations(id),
  status          text not null default 'active' check (status in ('active','to_confirm','inactive')),
  notes           text not null default '' check (length(notes) <= 500),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index if not exists products_name on procurement.products(category_id, lower(name_it));
create index if not exists products_location on procurement.products(location_id);

create table if not exists procurement.product_supplier_relationships (
  id                      uuid primary key default gen_random_uuid(),
  product_id              uuid not null references procurement.products(id) on delete cascade,
  supplier_id             uuid not null references procurement.suppliers(id),
  sku                     text not null default '' check (length(sku) <= 60),
  purchase_unit           text check (purchase_unit in ('litre','millilitre','kilogram','gram','piece','box','package','bottle','cassetto','pack')),
  stock_per_purchase_unit numeric(12,3) check (stock_per_purchase_unit > 0),   -- empty until you set it
  price                   numeric(10,4) check (price >= 0),                    -- per purchase unit, VAT excluded
  is_primary              boolean not null default true,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (product_id, supplier_id)
);
create unique index if not exists psr_one_primary on procurement.product_supplier_relationships(product_id) where is_primary;
create index if not exists psr_supplier on procurement.product_supplier_relationships(supplier_id);

create table if not exists procurement.reorder_rules (
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null unique references procurement.products(id) on delete cascade,
  strategy        text not null default 'manual' check (strategy in ('frequency','minimum','periodic','expiry','manual')),
  minimum_stock   numeric(12,3) check (minimum_stock >= 0),
  target_stock    numeric(12,3) check (target_stock >= 0),
  safety_stock    numeric(12,3) check (safety_stock >= 0),
  normal_quantity numeric(12,3) check (normal_quantity > 0),     -- in stock units
  frequency_days  int check (frequency_days between 1 and 365),
  warning_days    int check (warning_days between 0 and 365),
  note            text not null default '' check (length(note) <= 200),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- restaurant menu, for reference and later recipes. These are dishes, not things to buy.
create table if not exists procurement.menu_reference (
  id      uuid primary key default gen_random_uuid(),
  section text not null,
  name_it text not null,
  sort    int not null default 0,
  unique (section, name_it)
);

-- ---------------------------------------------------------------------
-- 3. Rules that must hold whatever the screen does
-- ---------------------------------------------------------------------
-- a supplier can only be linked to products of the departments it serves (checked by the database, not only the screen)
create or replace function procurement.check_supplier_department() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from procurement.product_supplier_relationships r
      join procurement.products p on p.id = r.product_id
      join procurement.categories c on c.id = p.category_id
      join procurement.suppliers s on s.id = r.supplier_id
     where not c.department_code = any (s.departments)
  ) then
    raise exception 'This supplier does not serve the department of this product';
  end if;
  return null;
end $$;

create or replace function procurement.touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create or replace function procurement.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  insert into procurement.audit_logs(user_id, action, entity, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(v ->> 'id', v ->> 'user_id', v ->> 'code'),
          case when tg_op = 'UPDATE' then jsonb_build_object('before', to_jsonb(old), 'after', v) else v end);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['user_profiles','departments','suppliers','supplier_contacts','supplier_delivery_schedules','categories',
                           'storage_locations','products','product_supplier_relationships','reorder_rules','menu_reference'] loop
    execute format('drop trigger if exists log_change on procurement.%I', t);
    execute format('create trigger log_change after insert or update or delete on procurement.%I for each row execute function procurement.log_change()', t);
  end loop;
  foreach t in array array['user_profiles','suppliers','supplier_contacts','supplier_delivery_schedules','products',
                           'product_supplier_relationships','reorder_rules'] loop
    execute format('drop trigger if exists touch on procurement.%I', t);
    execute format('create trigger touch before update on procurement.%I for each row execute function procurement.touch()', t);
  end loop;
  foreach t in array array['product_supplier_relationships','products','categories','suppliers'] loop
    execute format('drop trigger if exists supplier_department on procurement.%I', t);
    execute format('create trigger supplier_department after insert or update on procurement.%I for each statement execute function procurement.check_supplier_department()', t);
  end loop;

  -- -------------------------------------------------------------------
  -- 4. Security: RLS on every table; the buyer only
  -- -------------------------------------------------------------------
  for t in select tablename from pg_tables where schemaname = 'procurement' loop
    execute format('alter table procurement.%I enable row level security', t);
    execute format('revoke all on procurement.%I from public, anon, authenticated', t);
  end loop;
  foreach t in array array['user_profiles','departments','suppliers','supplier_contacts','supplier_delivery_schedules','categories',
                           'storage_locations','products','product_supplier_relationships','reorder_rules','menu_reference'] loop
    execute format('drop policy if exists buyer_only on procurement.%I', t);
    execute format('create policy buyer_only on procurement.%I for all to authenticated using ((select procurement.is_buyer())) with check ((select procurement.is_buyer()))', t);
    execute format('grant select, insert, update on procurement.%I to authenticated', t);
  end loop;
end $$;

-- rows that may really be removed (products and suppliers are switched off, not deleted)
grant delete on procurement.supplier_contacts, procurement.supplier_delivery_schedules,
                procurement.product_supplier_relationships, procurement.menu_reference to authenticated;

-- history: the buyer reads it, nobody edits it
drop policy if exists buyer_reads on procurement.audit_logs;
create policy buyer_reads on procurement.audit_logs for select to authenticated using ((select procurement.is_buyer()));
grant select on procurement.audit_logs to authenticated;
-- procurement.access has no policy and no grant: no app user can read or change it

revoke all on all functions in schema procurement from public, anon, authenticated;
grant execute on function procurement.is_listed(), procurement.is_buyer(), procurement.require_buyer() to authenticated;

commit;
