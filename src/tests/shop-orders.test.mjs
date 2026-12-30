import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createDatabase, users } from './database.mjs';

const { owner, stranger, buyer, unverified } = users;
let db;
before(async () => { db = await createDatabase(); });
after(() => db.close());
beforeEach(async () => {
  await db.admin('truncate business_profiles cascade');
  for (const [slug, user] of [['desks', owner], ['rival', stranger]]) {
    const [{ id }] = await db.admin(`insert into business_profiles (slug, name, category, area, listing_status) values ($1, $1, 'Services', 'Mbare', 'published') returning id`, [slug]);
    await db.admin(`insert into business_memberships (business_id, user_id, role, status) values ($1, $2, 'owner', 'active')`, [id, user]);
  }
});
const call = (user, fn, args = {}) => {
  const names = Object.keys(args);
  return db.as(user, `select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`)}) as r`, Object.values(args)).then(r => r[0].r);
};
const save = (change = {}, user = owner) => call(user, 'shop_save', { p_slug: 'desks', p_id: null, p_name: 'Office desk', p_description: '', p_price: 60, p_photo: null, p_available: true, ...change });
const manage = (user = owner, slug = 'desks') => call(user, 'shop_manage', { p_slug: slug });
const products = async () => (await manage()).products;
const order = (items, total, change = {}, user = buyer) => call(user, 'shop_order', { p_slug: 'desks', p_items: JSON.stringify(items), p_total: total, p_name: 'Test Buyer', p_delivery: false, p_address: '', p_note: '', ...change });
const status = (user, id, to) => call(user, 'shop_set_status', { p_id: id, p_status: to });

test('only the people who run a business can manage its page', async () => {
  await save();
  const [{ id }] = await products();
  for (const user of [stranger, buyer]) {
    await assert.rejects(manage(user), { code: 'PT403' });
    await assert.rejects(save({}, user), { code: 'PT403' });
    await assert.rejects(call(user, 'shop_delete', { p_slug: 'desks', p_id: id }), { code: 'PT403' });
    await assert.rejects(call(user, 'shop_settings', { p_slug: 'desks', p_delivers: true, p_cover: null }), { code: 'PT403' });
  }
  // Running another business gives no access to this product.
  await call(stranger, 'shop_delete', { p_slug: 'rival', p_id: id });
  await assert.rejects(save({ p_slug: 'rival', p_id: id, p_price: 1 }, stranger), { code: 'PT404' });
  assert.equal((await products())[0].price, 60);
  await assert.rejects(call(null, 'shop_manage', { p_slug: 'desks' }), { code: '42501' });
});

test('tables and helpers cannot be reached directly', async () => {
  for (const user of [null, buyer, owner]) {
    await assert.rejects(db.as(user, 'select * from business_orders'), { code: '42501' });
    await assert.rejects(db.as(user, 'select * from business_products'), { code: '42501' });
    await assert.rejects(db.as(user, `select _shop_managed('desks')`), { code: '42501' });
    await assert.rejects(db.as(user, `select _market_alerts()`), { code: '42501' });
  }
});

test('visitors see available products only, and photos must be the owner\'s own', async () => {
  await save();
  await save({ p_name: 'Hidden chair', p_available: false });
  await assert.rejects(save({ p_photo: `${buyer}/11111111-1111-4111-8111-111111111111.jpg` }), /photo/);
  const photo = `${owner}/11111111-1111-4111-8111-111111111111.jpg`;
  await call(owner, 'shop_settings', { p_slug: 'desks', p_delivers: true, p_cover: photo });
  const page = await call(null, 'shop_page', { p_slug: 'desks' });
  assert.deepEqual([page.cover, page.delivers, page.products.map(x => x.name)], [photo, true, ['Office desk']]);
  await db.admin(`update business_memberships set status = 'revoked'`);
  assert.equal(await call(null, 'shop_page', { p_slug: 'desks' }), null);
});

test('an order uses the shop\'s prices and moves step by step', async () => {
  await save();
  const [{ id }] = await products();
  await assert.rejects(order([{ id, quantity: 2 }], 2), { code: 'PT409' });
  assert.equal(await order([{ id, quantity: 2 }], 120), 1);
  await save({ p_id: id, p_price: 75 });
  const [placed] = (await manage()).orders;
  assert.deepEqual([placed.total, placed.items[0].price, placed.phone, placed.status], [120, 60, '+263771000004', 'new']);
  assert.equal(await call(owner, 'market_alerts'), 1);
  assert.deepEqual(await call(owner, 'shop_new_orders'), { desks: 1 });
  await assert.rejects(status(buyer, placed.id, 'accepted'), { code: 'PT409' });
  await assert.rejects(status(stranger, placed.id, 'cancelled'), { code: 'PT403' });
  await assert.rejects(status(owner, placed.id, 'completed'), { code: 'PT409' });
  await status(owner, placed.id, 'accepted');
  await assert.rejects(status(buyer, placed.id, 'cancelled'), { code: 'PT409' });
  await status(owner, placed.id, 'ready');
  await status(owner, placed.id, 'completed');
  await assert.rejects(status(owner, placed.id, 'cancelled'), { code: 'PT409' });
  assert.equal(await call(owner, 'market_alerts'), 0);
  const mine = await call(buyer, 'shop_my_orders');
  assert.deepEqual([mine.length, mine[0].business, mine[0].status], [1, 'desks', 'completed']);
  assert.deepEqual(await call(stranger, 'shop_my_orders'), []);
});

test('bad orders are refused', async () => {
  await save();
  await save({ p_name: 'Gone', p_available: false });
  const [a, gone] = await products();
  for (const quantity of [0, -1, 1.5, 1000, 'x', null]) await assert.rejects(order([{ id: a.id, quantity }], 60), /quantities/);
  await assert.rejects(order([{ id: a.id, quantity: 1 }, { id: a.id, quantity: 1 }], 120), /quantities/);
  await assert.rejects(order([], 0), /between 1 and 50/);
  await assert.rejects(order({ id: a.id }, 60), /at least one/);
  await assert.rejects(order([{ id: gone.id, quantity: 1 }], 60), { code: 'PT409' });
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60, { p_slug: 'rival' }), { code: 'PT409' });
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60, { p_delivery: true, p_address: '1 Main Road' }), /does not deliver/);
  await call(owner, 'shop_settings', { p_slug: 'desks', p_delivers: true, p_cover: null });
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60, { p_delivery: true, p_address: '' }), /delivery address/);
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60, {}, unverified), { code: 'PT401' });
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60, {}, null), { code: '42501' });
  for (let i = 0; i < 10; i++) await order([{ id: a.id, quantity: 1 }], 60);
  await assert.rejects(order([{ id: a.id, quantity: 1 }], 60), /too many open orders/);
});
