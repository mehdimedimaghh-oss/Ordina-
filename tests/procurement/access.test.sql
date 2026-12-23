-- Who can see and change procurement data. Runs on the local test database; rolled back at the end.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset footer off
begin;
create temp table r(n serial, test text, pass boolean);
grant all on r to anon, authenticated; grant usage on sequence r_n_seq to anon, authenticated;

insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'buyer@test.local'),
  ('00000000-0000-0000-0000-0000000000a1', 'other-owner@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'staff@test.local'),
  ('00000000-0000-0000-0000-0000000000d1', 'reception@test.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'nobody@test.local');
insert into public.app_users(user_id, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner'), ('00000000-0000-0000-0000-0000000000c1', 'staff'),
  ('00000000-0000-0000-0000-0000000000d1', 'reception');
delete from procurement.access;
insert into procurement.access(user_id) values ('00000000-0000-0000-0000-0000000000b1');
insert into procurement.departments(code, name_it) values ('test_a', 'A'), ('test_b', 'B');
insert into procurement.suppliers(code, name, departments) values ('t_sup', 'Test', '{test_a}');
insert into procurement.categories(department_code, name_it) values ('test_a', 'ca'), ('test_b', 'cb');
insert into procurement.products(name_it, category_id) select 'p_' || name_it, id from procurement.categories where department_code like 'test_%';

create function pg_temp.login(uid text, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'aal', aal)::text, true);
  perform set_config('role', case when uid = '' then 'anon' else 'authenticated' end, true);
end $$;
create function pg_temp.ok(t text, c boolean) returns void language sql as $$ insert into r(test, pass) values (t, coalesce(c, false)) $$;
create function pg_temp.refused(t text, stmt text) returns void language plpgsql as $$
begin execute stmt; perform pg_temp.ok(t, false); exception when others then perform pg_temp.ok(t, true); end $$;

-- every table in the schema, for everyone who is not allowed in: no row read, none changed
create function pg_temp.locked_out(who text) returns void language plpgsql as $$
declare t text; n bigint; bad text[] := '{}';
begin
  for t in select tablename from pg_tables where schemaname = 'procurement' loop
    begin execute format('select count(*) from procurement.%I', t) into n; if n > 0 then bad := bad || ('read ' || t); end if;
    exception when insufficient_privilege then null; end;
    begin execute format('delete from procurement.%I', t); get diagnostics n = row_count; if n > 0 then bad := bad || ('delete ' || t); end if;
    exception when insufficient_privilege then null; end;
  end loop;
  perform pg_temp.ok(who || ': reads and deletes nothing in any table ' || array_to_string(bad, ', '), cardinality(bad) = 0);
  begin update procurement.products set notes = 'x'; get diagnostics n = row_count; perform pg_temp.ok(who || ': cannot update', n = 0);
  exception when insufficient_privilege then perform pg_temp.ok(who || ': cannot update', true); end;
  perform pg_temp.refused(who || ': cannot insert', 'insert into procurement.suppliers(code, name) values (''x'', ''x'')');
  perform pg_temp.refused(who || ': cannot add itself to the access list', 'insert into procurement.access(user_id) values (auth.uid())');
  perform pg_temp.refused(who || ': server check refuses', 'select procurement.require_buyer()');
  perform pg_temp.refused(who || ': cannot read the restaurant stock here', 'select procurement.restaurant_stock()');
end $$;

select pg_temp.login('');                                                  select pg_temp.locked_out('anonymous');              reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000e1', 'aal2');      select pg_temp.locked_out('login without role');     reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000c1', 'aal2');      select pg_temp.locked_out('staff');                  reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000d1', 'aal2');      select pg_temp.locked_out('reception');              reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1', 'aal2');      select pg_temp.locked_out('another owner');          reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000b1', 'aal1');
select pg_temp.ok('buyer with password only: allowed in', procurement.is_buyer() and (select count(*) from procurement.products) >= 2); reset role;

select pg_temp.login('00000000-0000-0000-0000-0000000000b1', 'aal2');
insert into procurement.stock_counts(product_id, quantity) select id, 3 from procurement.products where name_it = 'p_ca';
select pg_temp.ok('buyer keeps a count', (select c.quantity from procurement.stock_counts c join procurement.products p on p.id = c.product_id where p.name_it = 'p_ca') = 3);
select pg_temp.ok('buyer reads the restaurant stock', jsonb_typeof(procurement.restaurant_stock() -> 'items') = 'array');
select pg_temp.ok('buyer with code: reads', (select count(*) from procurement.products) >= 2);
insert into procurement.suppliers(code, name) values ('t_new', 'New');
update procurement.products set notes = 'seen' where name_it = 'p_ca';
select pg_temp.ok('buyer with code: writes', (select notes from procurement.products where name_it = 'p_ca') = 'seen');
select pg_temp.ok('changes are logged with the user', exists (select 1 from procurement.audit_logs where entity = 'products' and action = 'update' and user_id = auth.uid()));
select pg_temp.refused('buyer cannot edit the log', 'update procurement.audit_logs set action = ''x''');
select pg_temp.refused('buyer cannot delete the log', 'delete from procurement.audit_logs');
select pg_temp.refused('buyer cannot delete products', 'delete from procurement.products');
select pg_temp.refused('buyer cannot change the access list', 'update procurement.access set user_id = user_id');
insert into procurement.product_supplier_relationships(product_id, supplier_id)
  select p.id, s.id from procurement.products p, procurement.suppliers s where p.name_it = 'p_ca' and s.code = 't_sup';
select pg_temp.ok('supplier linked in its department', true);
select pg_temp.refused('supplier refused outside its department', $$insert into procurement.product_supplier_relationships(product_id, supplier_id)
  select p.id, s.id from procurement.products p, procurement.suppliers s where p.name_it = 'p_cb' and s.code = 't_sup'$$);
select pg_temp.refused('cannot move a linked product to a forbidden department', $$update procurement.products set category_id = (select id from procurement.categories where name_it = 'cb') where name_it = 'p_ca'$$);
reset role;

select pg_temp.refused('only one person can be on the access list', $$insert into procurement.access(user_id) values ('00000000-0000-0000-0000-0000000000a1')$$);
select pg_temp.ok('every table has Row Level Security', not exists (select 1 from pg_tables where schemaname = 'procurement' and not rowsecurity));
select pg_temp.ok('anonymous has no access to the schema', not has_schema_privilege('anon', 'procurement', 'usage'));
select pg_temp.ok('no function is callable by anonymous', not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'procurement' and has_function_privilege('anon', p.oid, 'execute')));
select pg_temp.ok('existing roles unchanged', (select string_agg(role, ',' order by role) from public.app_users) = 'owner,reception,staff');

select test, case when pass then 'PASS' else 'FAIL' end as result from r order by n;
select count(*) filter (where pass) as passed, count(*) filter (where not pass) as failed from r;
select 1 / (case when exists (select 1 from r where not pass) then 0 else 1 end) as all_passed;
rollback;
