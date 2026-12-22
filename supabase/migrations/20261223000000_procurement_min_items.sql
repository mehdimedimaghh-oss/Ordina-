-- Procurement: smallest number of different products a supplier accepts in one order (1 = no minimum).
-- Run once in Supabase → SQL Editor, after the foundation file. Safe to run again.
alter table procurement.suppliers add column if not exists min_items smallint not null default 3 check (min_items between 1 and 100);
