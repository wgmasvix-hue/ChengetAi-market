import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createDatabase, users } from './database.mjs';

const { owner, stranger, buyer, reviewer } = users;
const phones = { [owner]: '+263771000001', [stranger]: '+263771000002', [buyer]: '+263771000004' };
let db;
before(async () => { db = await createDatabase(); await db.admin('insert into moderators values ($1)', [reviewer]); });
after(() => db.close());
beforeEach(() => db.admin('truncate business_profiles cascade'));

const call = (user, fn, args = {}) => {
  const names = Object.keys(args);
  return db.as(user, `select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`)}) as r`, Object.values(args)).then(r => r[0].r);
};
let n = 0;
const suggest = (user, name = 'Test Shop', landmark = 'Near the school') => db.as(user,
  `insert into business_profiles (slug, name, category, area, landmark, created_by) values ($1, $2, 'Services', 'Mungate', $3, $4) returning id`, [`shop-${++n}`, name, landmark, user]).then(r => r[0].id);
const claim = (user, profile, role = 'owner') => db.as(user,
  `insert into business_claims (business_id, claimant_id, claimant_name, claimant_phone, claimant_role) values ($1, $2, 'Test Person', $3, $4) returning id`, [profile, user, phones[user], role]).then(r => r[0].id);
const approve = (profile, change = {}, user = reviewer) => call(user, 'directory_approve', { p_profile: profile, p_claim: null, p_slug: 'test-shop', p_existing: false, p_name: 'Test Shop',
  p_category: 'Services', p_area: 'Mungate', p_landmark: '', p_address: '', p_hours: '', p_phone: '', p_description: '', ...change });
const reject = (profile, claimId = null, user = reviewer) => call(user, 'directory_reject', { p_profile: profile, p_claim: claimId, p_note: 'Could not confirm' });
const live = () => db.as(null, 'select slug, name, phone, verification_status from business_profiles order by name');
const members = () => db.admin(`select user_id, role from business_memberships where status = 'active'`);

test('only reviewers can see or decide', async () => {
  const id = await suggest(owner);
  for (const user of [owner, stranger]) {
    await assert.rejects(call(user, 'directory_review'), { code: 'PT403' });
    await assert.rejects(approve(id, {}, user), { code: 'PT403' });
    await assert.rejects(reject(id, null, user), { code: 'PT403' });
  }
  await assert.rejects(call(null, 'directory_review'), { code: '42501' });
  assert.deepEqual(await live(), []);
});

test('an approved suggestion goes live with the reviewed details, without an owner', async () => {
  const id = await suggest(owner);
  assert.equal((await call(reviewer, 'directory_review')).suggestions[0].from, phones[owner]);
  await assert.rejects(approve(id, { p_phone: '0771234567' }), /country code/);
  await approve(id, { p_name: 'Better Name', p_phone: '+263 77 123 4567' });
  assert.deepEqual(await live(), [{ slug: 'test-shop', name: 'Better Name', phone: '+263 77 123 4567', verification_status: 'unverified' }]);
  assert.deepEqual(await members(), []);
  assert.deepEqual(await call(owner, 'directory_mine'), [{ kind: 'suggestion', name: 'Better Name', status: 'published', note: null, slug: 'test-shop' }]);
});

test('an approved claim confirms the business and makes the claimant a member', async () => {
  const id = await suggest(owner, 'Test Shop', null);
  const claimId = await claim(owner, id, 'authorized_representative');
  const review = await call(reviewer, 'directory_review');
  assert.equal(review.suggestions.length, 0);
  assert.equal(review.claims[0].phone_checked, true);
  await approve(id, { p_claim: claimId });
  assert.equal((await live())[0].verification_status, 'owner_verified');
  assert.deepEqual(await members(), [{ user_id: owner, role: 'manager' }]);
  await assert.rejects(approve(id, { p_claim: claimId }), { code: 'PT404' });
});

test('a rejected claim gives nothing and tells the claimant why', async () => {
  const id = await suggest(owner, 'Test Shop', null);
  await reject(id, await claim(owner, id));
  assert.deepEqual([await live(), await members()], [[], []]);
  const review = await call(reviewer, 'directory_review');
  assert.deepEqual([review.claims, review.suggestions], [[], []]);
  assert.deepEqual(await call(owner, 'directory_mine'), [{ kind: 'claim', name: 'Test Shop', status: 'rejected', note: 'Could not confirm', slug: null }]);
});

test('a second record for a listed business is merged, not duplicated', async () => {
  await approve(await suggest(stranger));
  const id = await suggest(owner, 'Test Shop', null);
  const claimId = await claim(owner, id);
  await assert.rejects(approve(id, { p_claim: claimId }), /already uses this page/);
  await assert.rejects(approve(id, { p_claim: claimId, p_slug: 'test-shop-2' }), /already approved in this area/);
  await approve(id, { p_claim: claimId, p_existing: true });
  assert.equal((await live()).length, 1);
  assert.equal((await live())[0].verification_status, 'owner_verified');
  assert.deepEqual(await members(), [{ user_id: owner, role: 'owner' }]);
});

test('merging copes with one person having two pending claims', async () => {
  const listed = await suggest(stranger);
  await approve(listed);
  await claim(owner, listed);
  const id = await suggest(owner, 'Test Shop', null);
  await approve(id, { p_claim: await claim(owner, id), p_existing: true });
  assert.equal((await call(reviewer, 'directory_review')).claims.length, 0);
  assert.equal((await call(owner, 'directory_mine')).filter(x => x.kind === 'claim').length, 1);
});

test('later edits keep the owner; a second claim waits for its own decision', async () => {
  const id = await suggest(owner);
  await approve(id, { p_claim: await claim(owner, id) });
  await claim(stranger, id);
  await approve(id, { p_name: 'New Name' });
  assert.deepEqual((await live()).map(x => [x.name, x.verification_status]), [['New Name', 'owner_verified']]);
  assert.equal((await call(reviewer, 'directory_review')).claims.length, 1);
});

test('taking a business down removes access and frees its address', async () => {
  const id = await suggest(owner);
  await approve(id, { p_claim: await claim(owner, id) });
  await reject(id);
  assert.deepEqual([await live(), await members()], [[], []]);
  await approve(await suggest(stranger));
  assert.equal((await live())[0].slug, 'test-shop');
});

test('confirmed owners edit their own listing, and nobody else can', async () => {
  const id = await suggest(owner);
  await approve(id, { p_claim: await claim(owner, id) });
  const edit = (user, change = {}) => call(user, 'directory_edit', { p_slug: 'test-shop', p_landmark: 'New place', p_address: '', p_hours: 'Daily 8 to 5', p_phone: '+263771234567', p_description: '', ...change });
  await edit(owner);
  assert.deepEqual((await call(owner, 'directory_managed')).map(x => [x.landmark, x.hours, x.phone]), [['New place', 'Daily 8 to 5', '+263771234567']]);
  await assert.rejects(edit(owner, { p_phone: '077' }), /country code/);
  await assert.rejects(edit(stranger), { code: 'PT403' });
  await assert.rejects(edit(null), { code: '42501' });
  assert.deepEqual(await call(stranger, 'directory_managed'), []);
  await reject(id);
  await assert.rejects(edit(owner), { code: 'PT403' });
});
