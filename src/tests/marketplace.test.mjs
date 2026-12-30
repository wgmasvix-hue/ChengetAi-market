import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createDatabase, users } from './database.mjs';

const { owner: seller, stranger: ann, buyer: ben, reviewer, unverified } = users;
let db;
before(async () => { db = await createDatabase(); await db.admin('insert into moderators values ($1)', [reviewer]); });
after(() => db.close());
beforeEach(() => db.admin('truncate marketplace_listings, marketplace_contact_views cascade'));

const call = (user, fn, args = {}) => {
  const names = Object.keys(args);
  return db.as(user, `select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`)}) as r`, Object.values(args)).then(r => r[0].r);
};
const item = { p_title: 'Garden chairs', p_listing_type: 'product', p_category: 'Home & furniture', p_description: 'Four plastic garden chairs in good condition.', p_sale_type: 'auction',
  p_price: 10, p_days: 3, p_area: 'Mungate', p_landmark: '', p_condition: 'Used', p_seller_name: 'Test Seller', p_photos: [] };
const create = (change = {}, user = seller) => call(user, 'market_create', { ...item, ...change });
const publish = async (change, user) => { const id = await create(change, user); await call(reviewer, 'market_moderate', { p_id: id, p_approve: true }); return id; };
const bid = (user, id, amount, name = 'Test Buyer') => call(user, 'market_bid', { p_id: id, p_amount: amount, p_name: name });
const view = (user, id) => call(user, 'market_listing', { p_id: id });
const end = id => db.admin(`update marketplace_listings set ends_at = now() - interval '1 second' where id = $1`, [id]);

test('adverts wait for approval, and approval starts the clock', async () => {
  const id = await create();
  assert.deepEqual(await call(null, 'market_browse'), []);
  await assert.rejects(view(null, id), { code: 'PT404' });
  assert.equal((await view(seller, id)).status, 'pending');
  await assert.rejects(call(seller, 'market_moderate', { p_id: id, p_approve: true }), { code: 'PT403' });
  await assert.rejects(bid(ann, id, 10), { code: 'PT404' });
  await db.admin(`update marketplace_listings set created_at = now() - interval '5 days'`);
  await call(reviewer, 'market_moderate', { p_id: id, p_approve: true });
  const [card] = await call(null, 'market_browse');
  assert.equal(card.id, id);
  assert.ok(card.seconds_left > 3 * 86400 - 60);
});

test('bids must start at the asking price and rise by the step', async () => {
  const id = await publish();
  await assert.rejects(bid(ann, id, 9.99), /at least US\$10\.00/);
  await bid(ann, id, 10);
  await assert.rejects(bid(ben, id, 10.49), /at least US\$10\.50/);
  await assert.rejects(bid(ben, id, 11.005), /at least/);
  await assert.rejects(bid(ben, id, NaN), /too high|at least/);
  await bid(ben, id, 30);
  assert.equal(Number((await view(null, id)).minimum_bid), 31);
  const { current_bid, bid_count } = await view(null, id);
  assert.deepEqual([Number(current_bid), bid_count], [30, 2]);
});

test('sellers, leaders, visitors and unverified accounts cannot bid', async () => {
  const id = await publish();
  await assert.rejects(bid(seller, id, 20), /own item/);
  await bid(ann, id, 20);
  await assert.rejects(bid(ann, id, 30), /already have the highest/);
  await assert.rejects(bid(unverified, id, 30), { code: 'PT401' });
  await assert.rejects(bid(null, id, 30), { code: '42501' });
  await assert.rejects(bid(ben, await publish({ p_sale_type: 'fixed' }), 30), { code: 'PT404' });
});

test('bidding stops at the end, and a last-minute bid adds two minutes', async () => {
  const id = await publish();
  await db.admin(`update marketplace_listings set ends_at = now() + interval '20 seconds' where id = $1`, [id]);
  await bid(ann, id, 10);
  assert.ok((await view(null, id)).seconds_left > 100);
  await end(id);
  await assert.rejects(bid(ben, id, 50), /ended/);
  assert.deepEqual(await call(null, 'market_browse'), []);
});

test('only the seller sees the winner, and only after bidding ends', async () => {
  const id = await publish();
  await bid(ann, id, 10, 'Ann');
  await bid(ben, id, 15, 'Ben');
  assert.equal((await view(seller, id)).winner, null);
  await end(id);
  assert.deepEqual((await view(seller, id)).winner, { name: 'Ben', phone: '+263771000004', amount: 15 });
  assert.equal((await view(ann, id)).winner, null);
  assert.equal((await call(ben, 'market_contact', { p_id: id })).phone, '+263771000001');
  await assert.rejects(call(ann, 'market_contact', { p_id: id }), { code: 'PT404' });
});

test('the seller can move on when a winner does not buy', async () => {
  const id = await publish();
  await bid(ann, id, 10, 'Ann');
  await bid(ben, id, 15, 'Ben');
  await assert.rejects(call(seller, 'market_next_bidder', { p_id: id }), { code: 'PT403' });
  await end(id);
  await assert.rejects(call(ann, 'market_next_bidder', { p_id: id }), { code: 'PT403' });
  await call(seller, 'market_next_bidder', { p_id: id });
  assert.equal((await view(seller, id)).winner.name, 'Ann');
  await call(seller, 'market_next_bidder', { p_id: id });
  assert.equal((await view(seller, id)).winner, null);
  await call(seller, 'market_close', { p_id: id, p_sold: true });
  assert.equal((await view(null, id)).status, 'sold');
});

test('public answers contain no phone numbers, bidder names or user ids', async () => {
  const id = await publish();
  await bid(ann, id, 10, 'Secret Name');
  for (const user of [null, ben]) {
    const text = JSON.stringify([await view(user, id), await call(user, 'market_browse')]);
    assert.doesNotMatch(text, /26377|Secret Name|1111-4111|2222-4222/);
  }
  assert.deepEqual((await view(ann, id)).bids.map(b => [b.bidder, b.you]), [[1, true]]);
  await assert.rejects(call(null, 'market_contact', { p_id: id }), { code: '42501' });
});

test('clients cannot reach the tables or helpers directly', async () => {
  const id = await publish();
  for (const user of [null, seller, ann]) {
    for (const table of ['marketplace_listings', 'marketplace_bids', 'marketplace_reports', 'marketplace_contact_views', 'moderators'])
      await assert.rejects(db.as(user, `select * from ${table}`), { code: '42501' });
    await assert.rejects(call(user, '_market_contact', { p_user: ann, p_listing: id }), { code: '42501' });
  }
  await assert.rejects(db.as(seller, `update marketplace_listings set status = 'published'`), { code: '42501' });
  await assert.rejects(db.as(seller, 'insert into moderators values ($1)', [seller]), { code: '42501' });
  await assert.rejects(call(ann, 'market_review'), { code: 'PT403' });
});

test('adverts are checked', async () => {
  await assert.rejects(create({ p_price: 0 }), { code: '23514' });
  await assert.rejects(create({ p_days: 30 }), /how long/);
  await assert.rejects(create({ p_listing_type: 'service' }), { code: '23514' });
  await assert.rejects(create({ p_photos: [`${ann}/11111111-1111-4111-8111-111111111111.jpg`] }), /photos/);
  await create({ p_photos: [`${seller}/11111111-1111-4111-8111-111111111111.jpg`] });
  await assert.rejects(create({}, unverified), { code: 'PT401' });
  for (let i = 1; i < 20; i++) await create();
  await assert.rejects(create(), /20 open items/);
});

test('sellers manage only their own items', async () => {
  const id = await publish();
  await assert.rejects(call(ann, 'market_close', { p_id: id, p_sold: false }), { code: 'PT403' });
  await call(seller, 'market_close', { p_id: id, p_sold: false });
  await assert.rejects(bid(ann, id, 20), { code: 'PT404' });
  assert.deepEqual(await call(seller, 'market_mine'), { selling: [], bidding: [] });
});

test('search, filters and sorting', async () => {
  const chairs = await publish();
  const maize = await publish({ p_title: 'White maize bucket', p_description: 'Dry shelled maize, this season.', p_category: 'Fresh produce', p_sale_type: 'fixed', p_price: 4, p_area: 'Showground' });
  const ids = args => call(null, 'market_browse', args).then(r => r.map(x => x.id));
  assert.deepEqual(await ids({ p_query: 'garden CHAIRS' }), [chairs]);
  assert.deepEqual(await ids({ p_query: '%' }), []);
  assert.deepEqual(await ids({ p_sale: 'fixed' }), [maize]);
  assert.deepEqual(await ids({ p_area: 'Mungate', p_category: 'Home & furniture' }), [chairs]);
  assert.deepEqual(await ids({ p_sort: 'low' }), [maize, chairs]);
  assert.deepEqual(await ids({ p_sort: 'ending' }), [chairs, maize]);
});

test('reports reach reviewers, who can reject with a reason', async () => {
  const id = await publish();
  await call(ann, 'market_report', { p_id: id, p_reason: 'Looks like a scam' });
  assert.deepEqual((await call(reviewer, 'market_review'))[0].reports, ['Looks like a scam']);
  await call(reviewer, 'market_moderate', { p_id: id, p_approve: false, p_note: 'Not allowed' });
  assert.equal((await call(seller, 'market_mine')).selling[0].review_note, 'Not allowed');
  assert.deepEqual(await call(null, 'market_browse'), []);
});

test('one account cannot collect many seller numbers in a day', async () => {
  const id = await publish();
  await db.admin(`insert into marketplace_listings (id, seller_id, seller_name, seller_phone, listing_type, title, category, description, price, area)
    select gen_random_uuid(), $1, 'S', '+263', 'product', 'Filler item', 'Other', repeat('x', 30), 1, 'Mungate' from generate_series(1, 30)`, [seller]);
  await db.admin(`insert into marketplace_contact_views (user_id, listing_id) select $1, id from marketplace_listings where id <> $2`, [ann, id]);
  await assert.rejects(call(ann, 'market_contact', { p_id: id }), /tomorrow/);
  assert.equal((await call(ben, 'market_contact', { p_id: id })).phone, '+263771000001');
});

test('photos go only into the seller\'s own folder', async () => {
  const upload = (user, name) => db.as(user, `insert into storage.objects (bucket_id, name) values ('listing-photos', $1)`, [name]);
  await upload(seller, `${seller}/a.jpg`);
  await assert.rejects(upload(ann, `${seller}/b.jpg`), { code: '42501' });
  await assert.rejects(upload(null, `${seller}/c.jpg`), { code: '42501' });
});

test('the badge counts what needs attention', async () => {
  const alerts = user => call(user, 'market_alerts');
  await create();
  assert.deepEqual([await alerts(reviewer), await alerts(ann)], [1, 0]);
  const id = await publish();
  await bid(ann, id, 10);
  assert.equal(await alerts(ann), 0);
  await bid(ben, id, 20);
  assert.deepEqual([await alerts(ann), await alerts(ben), await alerts(seller)], [1, 0, 0]);
  await end(id);
  assert.deepEqual([await alerts(ann), await alerts(ben), await alerts(seller)], [0, 1, 1]);
  await call(seller, 'market_close', { p_id: id, p_sold: true });
  assert.deepEqual([await alerts(ben), await alerts(seller)], [0, 0]);
  await assert.rejects(alerts(null), { code: '42501' });
});

test('an item can be posted without a description or condition', async () => {
  const id = await publish({ p_title: 'Two garden hoes', p_description: '', p_condition: '', p_sale_type: 'fixed', p_price: 5 });
  const [row] = await db.admin(`select description, condition from marketplace_listings where id = '${id}'`);
  assert.deepEqual(row, { description: '', condition: null });
});
