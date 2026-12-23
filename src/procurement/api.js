// All procurement data calls. The database (Row Level Security) decides what is allowed, not this file.
// Nothing here is kept on the device.
import { sb } from '../store.js';

const db = () => sb.schema('procurement');
const must = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };
const mfa = async p => { const { data, error } = await p; if (error) throw new Error(error.message); return data; };

export async function loadCatalogue() {
  const read = (t, order) => must(db().from(t).select('*').order(order));
  const [departments, categories, suppliers, contacts, products, links, rules, schedules] = await Promise.all([
    read('departments', 'sort'), read('categories', 'name_it'), read('suppliers', 'name'), read('supplier_contacts', 'created_at'),
    read('products', 'name_it'), read('product_supplier_relationships', 'created_at'), read('reorder_rules', 'created_at'), read('supplier_delivery_schedules', 'created_at')]);
  // photos are optional: without their table (SQL not run yet) the icons are shown
  const pics = await db().from('product_images').select('*');
  const images = Object.fromEntries((pics.data || []).map(x => [x.product_id, x.image]));
  // optional like the photos: null until its table exists
  const c = await db().from('stock_counts').select('*');
  const counts = c.error ? null : c.data;
  return { departments, categories, suppliers, contacts, products, links, rules, schedules, images, counts, stock: await restaurantStock() };
}
// the restaurant's Scorte, read only; null when it cannot be read (SQL not run yet)
export async function restaurantStock() {
  const { data, error } = await db().rpc('restaurant_stock');
  return error ? null : data;
}
// a new row when there is no id; .single() makes a refused or missing row an error, never a silent "saved"
export const save = (table, id, values) => must(id ? db().from(table).update(values).eq('id', id).select().single() : db().from(table).insert(values).select().single());
export const saveImage = (product_id, image, exists) => must(exists
  ? db().from('product_images').update({ image }).eq('product_id', product_id).select().single()
  : db().from('product_images').insert({ product_id, image }).select().single());
export const removeImage = product_id => must(db().from('product_images').delete().eq('product_id', product_id));
export const saveCount = (product_id, values, exists) => must(exists
  ? db().from('stock_counts').update(values).eq('product_id', product_id).select().single()
  : db().from('stock_counts').insert({ product_id, ...values }).select().single());
export const removeCount = product_id => must(db().from('stock_counts').delete().eq('product_id', product_id));
export const remove = (table, id) => must(db().from(table).delete().eq('id', id));

// ---------- second factor (authenticator app) ----------
export const isBuyer = () => mfa(sb.schema('procurement').rpc('is_buyer'));
export const factors = () => mfa(sb.auth.mfa.listFactors());
export const verifyCode = (factorId, code) => mfa(sb.auth.mfa.challengeAndVerify({ factorId, code }));
export async function newFactor() {
  // a set-up that was never finished is thrown away first
  for (const f of (await factors()).all || []) if (f.status !== 'verified') await mfa(sb.auth.mfa.unenroll({ factorId: f.id }));
  return mfa(sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Procurement' }));
}
