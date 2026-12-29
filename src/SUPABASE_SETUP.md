# ChengetAi Market — Supabase setup

The business onboarding endpoints require a Supabase project.

## Environment

Copy `.env.example` to `.env.local` in this app directory and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never expose the Supabase service-role key to the browser or add it to a `NEXT_PUBLIC_` variable.

## Database

Apply migrations in filename order, including:

- `202612220002_marketplace_listings.sql`
- `202612220003_shared_business_identity.sql`

The new migration creates shared business profiles, memberships and owner claims. Business suggestions are inserted as pending and remain invisible to public visitors until approved through a trusted moderation workflow. Claims do not grant membership or editing permissions.

## Phone authentication

Enable Phone authentication and configure an SMS provider in Supabase Auth. The onboarding UI sends an SMS OTP and verifies it through Supabase Auth. SMS delivery, supported country coverage, rate limits and costs depend on the provider configured in the Supabase project.

## Current limitations

- A claim can create a pending business review record for a legacy directory entry that has not yet been migrated into the database. It does not silently grant ownership.
- Admin review/approval tooling is not included yet. Use a trusted server-side process with the service role to approve a claim and activate a membership.
- Marketplace listing creation and uploads still need to be connected to authenticated seller accounts and Supabase Storage.
- No service-role credential is required by the public onboarding routes.
