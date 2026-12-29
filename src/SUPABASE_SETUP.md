# ChengetAi Market — Supabase setup

The business onboarding endpoints require a Supabase project.

## Environment

Copy `.env.example` to `.env.local` in this app directory and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never expose the Supabase service-role key to the browser or add it to a `NEXT_PUBLIC_` variable.

## Database

Apply every file in `supabase/migrations` in filename order before setting the environment variables above. Do not skip `202612290001_access_rule_fixes.sql`: it stops users forging verification and reading private phone numbers. `npm test` checks these rules against a temporary database.

The business identity migration creates shared business profiles, memberships and owner claims. Business suggestions are inserted as pending and remain invisible to public visitors until approved through a trusted moderation workflow. Claims do not grant membership or editing permissions.

## Phone authentication

Enable Phone authentication and configure an SMS provider in Supabase Auth. The onboarding UI sends an SMS OTP and verifies it through Supabase Auth. SMS delivery, supported country coverage, rate limits and costs depend on the provider configured in the Supabase project.

## Current limitations

- A claim can create a pending business review record for a legacy directory entry that has not yet been migrated into the database. It does not silently grant ownership.
- Admin review/approval tooling is not included yet. Use a trusted server-side process with the service role to approve a claim and activate a membership.
- Marketplace listing creation and uploads still need to be connected to authenticated seller accounts and Supabase Storage.
- No service-role credential is required by the public onboarding routes.
