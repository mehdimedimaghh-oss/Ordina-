// Test only: stands in for supabase-js. Queries go to server.mjs, which runs them as the signed-in user with real Row Level Security.
const KEY = 'test-session';
const get = () => JSON.parse(sessionStorage.getItem(KEY));
const set = s => (s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY));
const post = async body => (await fetch('/test-api', { method: 'POST', body: JSON.stringify({ ...body, who: get() }) })).json();
class Query {
  constructor(schema, table) { this.q = { schema, table, kind: 'select', filters: [], order: null }; }
  select() { return this; }
  insert(v) { this.q.kind = 'insert'; this.q.values = v; return this; }
  update(v) { this.q.kind = 'update'; this.q.values = v; return this; }
  delete() { this.q.kind = 'delete'; return this; }
  eq(c, v) { this.q.filters.push([c, v]); return this; }
  gte() { return this; } lte() { return this; } lt() { return this; } gt() { return this; } is() { return this; } or() { return this; } range() { return this; } limit() { return this; }
  order(c) { this.q.order ||= c; return this; }
  single() { this.q.single = true; return this; }
  maybeSingle() { this.q.maybe = true; return this; }
  then(ok, no) { return post({ q: this.q }).then(ok, no); }
}
export function createClient() {
  const channel = { on() { return this; }, subscribe() { return this; }, presenceState: () => ({}), track: async () => {}, untrack: async () => {}, state: 'joined' };
  const ok = data => Promise.resolve({ data, error: null });
  return {
    from: t => new Query('public', t),
    schema: s => ({ from: t => new Query(s, t), rpc: name => post({ rpc: { schema: s, name } }) }),
    rpc: () => ok(null), channel: () => channel, removeChannel() {}, realtime: { connect() {} },
    auth: {
      getSession: async () => ({ data: { session: get() } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async ({ email }) => { const r = await post({ login: email }); if (r.data) set(r.data); return { data: { session: r.data }, error: r.error }; },
      signOut: async () => { set(null); return { error: null }; },
      mfa: {
        getAuthenticatorAssuranceLevel: () => ok({ currentLevel: get().aal }),
        listFactors: () => { const f = localStorage.getItem('test-factor') ? [{ id: 'f1', status: 'verified' }] : []; return ok({ all: f, totp: f }); },
        enroll: () => ok({ id: 'f1', totp: { qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg"/>', secret: 'TESTSECRET', uri: 'otpauth://totp/test' } }),
        unenroll: () => ok({}),
        challengeAndVerify: async ({ code }) => { if (code !== '123456') return { data: null, error: { message: 'Invalid TOTP code entered' } }; localStorage.setItem('test-factor', '1'); set({ ...get(), aal: 'aal2' }); return { data: {}, error: null }; },
      },
    },
  };
}
