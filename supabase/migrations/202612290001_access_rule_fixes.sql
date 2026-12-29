-- Access rule fixes, required before any client can reach this database.
-- Row policies decide which rows a user may touch. The column grants below
-- decide which fields they may set or read, so trusted fields (verification,
-- review, timestamps) and private phone numbers stay out of reach.

-- Business profiles -----------------------------------------------------------

revoke all on public.business_profiles from anon, authenticated;
grant select on public.business_profiles to anon, authenticated;
-- location_precision, verification_status and listing_status keep their safe
-- defaults: a submitter's coordinates are never presented as a verified pin.
grant insert (slug, name, category, description, phone, whatsapp, email, website,
  area, landmark, address, latitude, longitude, opening_hours, logo_url,
  cover_image_url, gallery_urls, created_by)
  on public.business_profiles to authenticated;

-- A pending suggestion must not block the real owner. Names are unique among
-- approved profiles, and each account can have one pending record per business.
-- A reviewer resolves competing pending records when publishing.
drop index if exists public.business_profiles_name_area_unique;
create unique index business_profiles_approved_name_area_unique
  on public.business_profiles (lower(trim(name)), lower(trim(area)))
  where listing_status in ('published', 'suspended');
create unique index business_profiles_pending_creator_unique
  on public.business_profiles (created_by, lower(trim(name)), lower(trim(area)))
  where listing_status = 'pending';

-- Memberships are created by trusted review tooling only.
revoke all on public.business_memberships from anon, authenticated;
grant select on public.business_memberships to authenticated;

-- Business claims -------------------------------------------------------------

revoke all on public.business_claims from anon, authenticated;
grant select on public.business_claims to authenticated;
grant insert (business_id, claimant_id, claimant_name, claimant_phone,
  claimant_role, evidence_note, evidence_urls)
  on public.business_claims to authenticated;
-- The existing policy limits this to withdrawing one's own pending claim.
grant update (status) on public.business_claims to authenticated;

create unique index business_claims_one_pending_per_claimant
  on public.business_claims (business_id, claimant_id)
  where status = 'pending';

-- Record phone verification from the sign-in system, never from the client, and
-- only when the claim uses the same number the account verified.
create or replace function public.set_claim_phone_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.phone_verified_at := (
    select u.phone_confirmed_at
    from auth.users u
    where u.id = new.claimant_id
      and regexp_replace(u.phone, '\D', '', 'g') = regexp_replace(new.claimant_phone, '\D', '', 'g')
  );
  return new;
end;
$$;
revoke all on function public.set_claim_phone_verification() from public, anon, authenticated;

drop trigger if exists business_claims_phone_verification on public.business_claims;
create trigger business_claims_phone_verification
before insert on public.business_claims
for each row execute function public.set_claim_phone_verification();

-- Marketplace listings --------------------------------------------------------

revoke all on public.marketplace_listings from anon, authenticated;
-- Everything except seller_phone.
grant select (id, seller_id, seller_name, listing_type, title, category,
  description, price_text, area, landmark, condition, quantity, image_urls,
  status, created_at, updated_at, business_id)
  on public.marketplace_listings to anon, authenticated;
grant insert (seller_id, seller_name, seller_phone, listing_type, title, category,
  description, price_text, area, landmark, condition, quantity, image_urls,
  business_id)
  on public.marketplace_listings to authenticated;
grant update (seller_name, seller_phone, listing_type, title, category,
  description, price_text, area, landmark, condition, quantity, image_urls,
  business_id)
  on public.marketplace_listings to authenticated;

-- An advert may carry a business only if the seller is an active member of it.
drop policy if exists "sellers can submit pending marketplace listings" on public.marketplace_listings;
create policy "sellers can submit pending marketplace listings"
  on public.marketplace_listings for insert to authenticated
  with check (
    seller_id = auth.uid() and status = 'pending'
    and (business_id is null or exists (
      select 1 from public.business_memberships m
      where m.business_id = marketplace_listings.business_id
        and m.user_id = auth.uid() and m.status = 'active'
    ))
  );

drop policy if exists "sellers can edit own pending marketplace listings" on public.marketplace_listings;
create policy "sellers can edit own pending marketplace listings"
  on public.marketplace_listings for update to authenticated
  using (seller_id = auth.uid() and status = 'pending')
  with check (
    seller_id = auth.uid() and status = 'pending'
    and (business_id is null or exists (
      select 1 from public.business_memberships m
      where m.business_id = marketplace_listings.business_id
        and m.user_id = auth.uid() and m.status = 'active'
    ))
  );

-- Ride requests ---------------------------------------------------------------

-- Every approved driver in an area can see open requests, so the passenger's
-- phone number must not be readable until a trusted function assigns a driver.
revoke select on public.ride_requests from anon, authenticated;
grant select (id, passenger_id, service_type, pickup_area, pickup_landmark,
  destination_area, destination_landmark, passenger_count, proposed_fare,
  currency, status, assigned_driver_id, created_at, updated_at)
  on public.ride_requests to authenticated;
