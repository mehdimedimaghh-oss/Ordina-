// Test only: the real app, with the Supabase library replaced by mock.js and a local Postgres behind it.
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
const here = p => fileURLToPath(new URL(p, import.meta.url));
const pool = new pg.Pool({ connectionString: process.env.TEST_DB });
const id = s => { if (!/^[a-z_]+$/.test(s)) throw new Error('bad name'); return `"${s}"`; };

async function asUser(who, sql, params) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)`,
      [who?.user.id || '', JSON.stringify({ sub: who?.user.id, aal: who?.aal })]);
    await c.query(`set local role ${who ? 'authenticated' : 'anon'}`);
    const r = await c.query(sql, params); await c.query('commit'); return r;
  } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
}
async function handle({ who, q, rpc, login }) {
  if (login) { const u = (await pool.query('select id, email from auth.users where email = $1', [login])).rows[0]; return u ? { data: { user: u, aal: 'aal1' }, error: null } : { data: null, error: { message: 'Invalid login credentials' } }; }
  if (rpc) return { data: (await asUser(who, `select ${id(rpc.schema)}.${id(rpc.name)}() as v`)).rows[0].v, error: null };
  const t = `${id(q.schema)}.${id(q.table)}`, params = [], p = v => `$${params.push(v)}`;
  const where = () => (q.filters.length ? ' where ' + q.filters.map(([c, v]) => `${id(c)} = ${p(v)}`).join(' and ') : '');
  let sql;
  if (q.kind === 'select') sql = `select * from ${t}${where()}${q.order ? ' order by ' + id(q.order) : ''}`;
  if (q.kind === 'insert') { const k = Object.keys(q.values); sql = `insert into ${t}(${k.map(id)}) values (${k.map(x => p(q.values[x]))}) returning *`; }
  if (q.kind === 'update') sql = `update ${t} set ${Object.entries(q.values).map(([k, v]) => `${id(k)} = ${p(v)}`)}${where()} returning *`;
  if (q.kind === 'delete') sql = `delete from ${t}${where()}`;
  const rows = (await asUser(who, sql, params)).rows;
  if (q.single && rows.length !== 1) return { data: null, error: { message: 'no row' } };
  return { data: q.single || q.maybe ? rows[0] || null : rows, error: null };
}
const api = { name: 'test-api', configureServer(s) { s.middlewares.use('/test-api', (req, res) => {
  let b = ''; req.on('data', d => { b += d; }); req.on('end', async () => {
    let out; try { out = await handle(JSON.parse(b)); } catch (e) { out = { data: null, error: { message: e.message } }; }
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(out));
  });
}); } };

export default defineConfig({
  root: here('../../..'),
  resolve: { alias: { '@supabase/supabase-js': here('./mock.js'), 'virtual:pwa-register': here('./nopwa.js') } },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '"https://test.local"', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '"test"', 'import.meta.env.VITE_STAFF_EMAIL': '"staff@test.local"' },
  server: { port: 5198, strictPort: true },
  plugins: [api],
});
