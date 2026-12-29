import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createDatabase, users } from './database.mjs';

const { owner, stranger, unverified } = users;
const DENIED = { code: '42501' };
const DUPLICATE = { code: '23505' };
let db;
before(async () => { db = await createDatabase(); });
after(() => db.close());
beforeEach(() => db.admin('truncate public.business_profiles, public.marketplace_listings, public.ride_requests, public.ride_driver_profiles cascade'));

let n = 0;
const suggest = (user, name = 'Test Shop') => db.as(user,
  `insert into business_profiles (slug, name, category, area, created_by) values ($1, $2, 'Services', 'Mungate', $3) returning *`, [`shop-${++n}`, name, user]).then(r => r[0]);
const publish = id => db.admin(`update business_profiles set listing_status = 'published' where id = $1`, [id]);
const claim = (user, business, phone = '+263771000001') => db.as(user,
  `insert into business_claims (business_id, claimant_id, claimant_name, claimant_phone, claimant_role) values ($1, $2, 'Test Person', $3, 'owner') returning *`, [business, user, phone]).then(r => r[0]);
const advert = (user, business = null) => db.as(user,
  `insert into marketplace_listings (seller_id, seller_name, seller_phone, listing_type, title, category, description, price_text, area, business_id)
   values ($1, 'Test Seller', '+263771000001', 'product', 'Test advert', 'Other', 'A description that is long enough.', '$5', 'Mungate', $2) returning id, status`, [user, business]).then(r => r[0]);

test('a pending suggestion does not block the real owner', async () => {
  await suggest(stranger);
  assert.equal((await suggest(owner)).listing_status, 'pending');
});

test('one account cannot suggest the same business twice', async () => {
  await suggest(owner);
  await assert.rejects(suggest(owner, ' test shop '), DUPLICATE);
});

test('two approved profiles cannot share a name and area', async () => {
  await publish((await suggest(owner)).id);
  const second = await suggest(stranger);
  await assert.rejects(publish(second.id), DUPLICATE);
});

test('submitters cannot set or change trusted profile fields', async () => {
  const { id } = await suggest(owner);
  for (const [field, value] of [['location_precision', 'verified_pin'], ['verification_status', 'platform_verified'], ['listing_status', 'published']]) {
    await assert.rejects(db.as(owner, `insert into business_profiles (slug, name, category, area, created_by, ${field}) values ('x', 'Other Shop', 'Services', 'Mungate', $1, $2)`, [owner, value]), DENIED);
    await assert.rejects(db.as(owner, `update business_profiles set ${field} = $1 where id = $2`, [value, id]), DENIED);
  }
});

test('phone verification comes from the account, for the same number only', async () => {
  const { id } = await suggest(owner);
  await publish(id);
  assert.ok((await claim(owner, id, '+263 77 100 0001')).phone_verified_at);
  assert.equal((await claim(stranger, id, '+263771000001')).phone_verified_at, null);
  assert.equal((await claim(unverified, id, '+263771000003')).phone_verified_at, null);
  await assert.rejects(db.as(owner, `insert into business_claims (business_id, claimant_id, claimant_name, claimant_phone, claimant_role, phone_verified_at) values ($1, $2, 'Test Person', '+263', 'owner', now())`, [id, owner]), DENIED);
});

test('one pending claim per person; it can be withdrawn but not approved', async () => {
  const { id } = await suggest(owner);
  await claim(owner, id);
  await assert.rejects(claim(owner, id), DUPLICATE);
  await assert.rejects(db.as(owner, `update business_claims set status = 'approved'`), DENIED);
  await assert.rejects(db.as(owner, `update business_claims set status = 'withdrawn', claimant_name = 'Changed'`), DENIED);
  await assert.rejects(db.as(owner, `insert into business_memberships (business_id, user_id, role, status) values ($1, $2, 'owner', 'active')`, [id, owner]), DENIED);
  await db.as(owner, `update business_claims set status = 'withdrawn'`);
  assert.equal((await db.admin('select status from business_claims'))[0].status, 'withdrawn');
  assert.equal((await claim(owner, id)).status, 'pending');
});

test('only active members can attach adverts to a business', async () => {
  const { id } = await suggest(owner);
  await publish(id);
  assert.equal((await advert(stranger)).status, 'pending');
  await assert.rejects(advert(stranger, id), DENIED);
  await assert.rejects(db.as(stranger, 'update marketplace_listings set business_id = $1', [id]), DENIED);
  await db.admin(`insert into business_memberships (business_id, user_id, role, status) values ($1, $2, 'owner', 'pending')`, [id, owner]);
  await assert.rejects(advert(owner, id), DENIED);
  await db.admin(`update business_memberships set status = 'active'`);
  assert.equal((await advert(owner, id)).status, 'pending');
});

test('seller phone numbers and unpublished adverts stay private', async () => {
  await advert(owner);
  assert.equal((await db.as(null, 'select id from marketplace_listings')).length, 0);
  await db.admin(`update marketplace_listings set status = 'published'`);
  assert.equal((await db.as(null, 'select id, title from marketplace_listings')).length, 1);
  await assert.rejects(db.as(null, 'select seller_phone from marketplace_listings'), DENIED);
  await assert.rejects(db.as(stranger, 'select seller_phone from marketplace_listings'), DENIED);
  await assert.rejects(db.as(owner, `insert into marketplace_listings (seller_id, status) values ($1, 'published')`, [owner]), DENIED);
});

test('visitors who are not signed in cannot write or read claims', async () => {
  await assert.rejects(db.as(null, `insert into business_profiles (slug, name, category, area) values ('a', 'Shop', 'Services', 'Mungate')`), DENIED);
  await assert.rejects(db.as(null, 'select * from business_claims'), DENIED);
});

test('approved drivers see open rides but not passenger phone numbers', async () => {
  await db.as(owner, `insert into ride_requests (passenger_id, pickup_area, pickup_landmark, destination_area, destination_landmark, proposed_fare, contact_phone) values ($1, 'Mungate', 'a', 'Showground', 'b', 2, '+263771000001')`, [owner]);
  await db.admin(`insert into ride_driver_profiles (user_id, display_name, phone, operating_areas, verification_status) values ($1, 'Driver', '+263', '{Mungate}', 'approved')`, [stranger]);
  assert.equal((await db.as(stranger, 'select id, pickup_area from ride_requests')).length, 1);
  await assert.rejects(db.as(stranger, 'select contact_phone from ride_requests'), DENIED);
});
