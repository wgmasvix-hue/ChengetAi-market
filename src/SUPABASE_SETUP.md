# ChengetAi Market — Supabase setup

The business onboarding endpoints require a Supabase project.

## Environment

Copy `.env.example` to `.env.local` in this app directory and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never expose the Supabase service-role key to the browser or add it to a `NEXT_PUBLIC_` variable.

## Database

Apply every file in `supabase/migrations` in filename order before setting the environment variables above. Do not skip `202612290001_access_rule_fixes.sql`: it stops users forging verification and reading private phone numbers. `npm test` checks these rules against a temporary database.

The business identity migration creates shared business profiles, memberships and owner claims. Business suggestions are inserted as pending and remain invisible to public visitors until a reviewer approves them. Approving a claim records the person as the owner or manager and marks the listing as confirmed.

## Phone authentication

Enable Phone authentication and configure an SMS provider in Supabase Auth. For testing, add test phone numbers with fixed codes there; no SMS is sent for them. The onboarding UI sends an SMS OTP and verifies it through Supabase Auth. Set `NEXT_PUBLIC_CODE_CHANNEL=whatsapp` to send codes by WhatsApp instead; Supabase supports this through Twilio only, and Twilio needs an approved WhatsApp sender. SMS delivery, supported country coverage, rate limits and costs depend on the provider configured in the Supabase project.

Keep **Enable phone confirmations** on. With it off, Supabase accepts a number without a code, so anyone could sign in as someone else. Raise the code expiry from 60 seconds to 300, because messages can arrive late. Remove the test numbers before launch.

## Marketplace

Without the two environment variables, `/marketplace` works through WhatsApp: sellers send their item to the team, who add it to `lib/items.ts`, and buyers contact the seller or make an offer directly. There is no bidding.

Setting the variables and rebuilding switches on phone sign-in, posting with photos, bidding and **My items**. It also moves claims and business suggestions from WhatsApp to SMS sign-in. Items in `lib/items.ts` keep their page but leave the list, so ask those sellers to post again. Do not set the variables before SMS codes work, or nobody can post, claim or suggest anything.

Every item needs approval. To make someone a reviewer, have them sign in on the site once, then run this in the Supabase SQL editor with their number (digits only, country code first):

```sql
insert into public.moderators select id from auth.users where phone = '263771234567';
```

Reviewers get a **Review requests** button under **My items**. It covers items for sale, business claims and suggested businesses. Approved businesses appear in the directory within about two minutes and can be edited or taken down on the same page.

How it works:

- Fixed-price items stay up for 30 days. Bidding lasts 1, 3 or 7 days, counted from approval.
- A bid in the last two minutes adds two more minutes.
- When bidding ends, the seller and the winner can see each other's number and arrange payment and collection themselves. If the winner does not buy, the seller can move to the next bidder.
- The `market_*` database functions enforce these rules. Browsers cannot read or write the tables directly.
- Photos go to the public `listing-photos` storage bucket, which the migration creates.

SMS codes cost money. Set low SMS rate limits in Supabase Auth and a spending limit with the SMS provider before launch, so that nobody can run up the bill. Leave CAPTCHA off for now: the sign-in form does not support it yet, so turning it on would block every sign-in.

## Current limitations

- A claim can create a pending business review record for a legacy directory entry that has not yet been migrated into the database. It does not silently grant ownership.
- Confirmed owners can edit their phone, hours, location and description under **My items**. Only a reviewer can change the name, category or area.
- They also get **Orders and products** there: products with prices and photos, a photo for the top of their page, delivery on or off, and each order from new to completed. The database works out every total from the business's own prices. There is no online payment; customers pay the business directly.
- Only businesses with a confirmed owner can take orders. Revoking the membership stops ordering at once.
- There are no SMS, WhatsApp or push alerts. A number on **My items** shows when someone is outbid, wins, gets an order, or has requests to review, but only while the site is open.
- The marketplace has not yet been tried against a hosted Supabase project. Test it with two phones before announcing it.
- No service-role credential is required by the public onboarding routes.
