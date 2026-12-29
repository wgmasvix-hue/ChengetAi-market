// A temporary Postgres with the parts of Supabase that the migrations rely on.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync, readdirSync } from 'node:fs';

export const users = {
  owner: '11111111-1111-4111-8111-111111111111',
  stranger: '22222222-2222-4222-8222-222222222222',
  unverified: '33333333-3333-4333-8333-333333333333',
};

export async function createDatabase() {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, phone text, phone_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values
      ('${users.owner}', '263771000001', now()),
      ('${users.stranger}', '263771000002', now()),
      ('${users.unverified}', '263771000003', null);`);
  const folder = new URL('../../supabase/migrations/', import.meta.url);
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), 'utf8'));

  return {
    // Runs as the database administrator, like trusted review tooling.
    admin: (sql, params) => db.query(sql, params).then(r => r.rows),
    // Runs as a signed-in user, or as an anonymous visitor when user is null.
    as: (user, sql, params) => db.transaction(async tx => {
      await tx.query(`select set_config('test.uid', $1, true)`, [user ?? '']);
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
      return (await tx.query(sql, params)).rows;
    }),
    close: () => db.close(),
  };
}
