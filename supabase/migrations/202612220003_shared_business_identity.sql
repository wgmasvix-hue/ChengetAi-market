-- Shared business identity and owner-claim foundation for ChengetAi Market.
-- A business is created once and can later power directory, marketplace,
-- services, promotions and rides. Claims are reviewed before access is granted.

create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(trim(name)) between 2 and 120),
  category text not null,
  description text,
  phone text,
  whatsapp text,
  email text,
  website text,
  area text not null,
  landmark text,
  address text,
  latitude double precision,
  longitude double precision,
  location_precision text not null default 'approximate'
    check (location_precision in ('approximate','owner_pin','verified_pin')),
  opening_hours jsonb not null default '{}'::jsonb,
  logo_url text,
  cover_image_url text,
  gallery_urls text[] not null default '{}',
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','phone_verified','owner_verified','platform_verified')),
  listing_status text not null default 'pending'
    check (listing_status in ('pending','published','rejected','suspended','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_profiles_valid_coordinates check (
    (latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)
  )
);

create index if not exists business_profiles_public_area_idx
  on public.business_profiles(listing_status, area, category);
create index if not exists business_profiles_name_search_idx
  on public.business_profiles using gin (to_tsvector('simple', name || ' ' || coalesce(description,'')));

create table if not exists public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','manager','staff')),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id,user_id)
);
create index if not exists business_memberships_user_idx
  on public.business_memberships(user_id,status);

create table if not exists public.business_claims (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  claimant_id uuid not null references auth.users(id) on delete cascade,
  claimant_name text not null check (char_length(trim(claimant_name)) between 2 and 120),
  claimant_phone text not null,
  claimant_role text not null check (claimant_role in ('owner','manager','authorized_representative')),
  evidence_note text,
  evidence_urls text[] not null default '{}',
  phone_verified_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','withdrawn','disputed')),
  reviewer_note text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists business_claims_review_idx
  on public.business_claims(status,created_at);
create index if not exists business_claims_claimant_idx
  on public.business_claims(claimant_id,created_at desc);

-- Marketplace adverts may optionally belong to a shared business profile.
alter table public.marketplace_listings
  add column if not exists business_id uuid references public.business_profiles(id) on delete set null;
create index if not exists marketplace_listings_business_idx
  on public.marketplace_listings(business_id,created_at desc);

alter table public.business_profiles enable row level security;
alter table public.business_memberships enable row level security;
alter table public.business_claims enable row level security;

-- Public visitors only see published profiles. Contact fields are public only
-- because the business owner/platform chose to publish the profile.
drop policy if exists "public can view published business profiles" on public.business_profiles;
create policy "public can view published business profiles"
  on public.business_profiles for select
  using (listing_status = 'published');

drop policy if exists "members can view their business profiles" on public.business_profiles;
create policy "members can view their business profiles"
  on public.business_profiles for select to authenticated
  using (exists (
    select 1 from public.business_memberships m
    where m.business_id = business_profiles.id
      and m.user_id = auth.uid() and m.status = 'active'
  ));

-- No self-service membership creation or role escalation. Trusted review
-- tooling/service role creates and activates memberships after claim approval.
drop policy if exists "users can view own business memberships" on public.business_memberships;
create policy "users can view own business memberships"
  on public.business_memberships for select to authenticated
  using (user_id = auth.uid());

-- Authenticated users can submit a claim for an existing listing. A pending
-- claim grants no profile edit rights and cannot create duplicate profiles.
drop policy if exists "users can submit own business claims" on public.business_claims;
create policy "users can submit own business claims"
  on public.business_claims for insert to authenticated
  with check (claimant_id = auth.uid() and status = 'pending' and reviewed_at is null and reviewed_by is null);

drop policy if exists "claimants can view own business claims" on public.business_claims;
create policy "claimants can view own business claims"
  on public.business_claims for select to authenticated
  using (claimant_id = auth.uid());

-- Claimants may withdraw only their own pending claims; they cannot approve
-- claims, change reviewer fields, or assign themselves business membership.
drop policy if exists "claimants can withdraw pending claims" on public.business_claims;
create policy "claimants can withdraw pending claims"
  on public.business_claims for update to authenticated
  using (claimant_id = auth.uid() and status = 'pending')
  with check (claimant_id = auth.uid() and status = 'withdrawn'
    and reviewed_at is null and reviewed_by is null);

-- Profile and membership writes are reserved for trusted server-side
-- moderation/admin workflows. Do not expose the service-role key in clients.

-- Community members may submit a new business profile for moderation.
-- Only pending, unverified records owned by the submitting account are allowed.
drop policy if exists "users can suggest pending business profiles" on public.business_profiles;
create policy "users can suggest pending business profiles"
  on public.business_profiles for insert to authenticated
  with check (
    created_by = auth.uid()
    and listing_status = 'pending'
    and verification_status = 'unverified'
  );

-- Prevent duplicate business identities in the same neighbourhood.
create unique index if not exists business_profiles_name_area_unique
  on public.business_profiles (lower(trim(name)), lower(trim(area)));

drop policy if exists "creators can view own pending business profiles" on public.business_profiles;
create policy "creators can view own pending business profiles"
  on public.business_profiles for select to authenticated
  using (created_by = auth.uid() and listing_status = 'pending');
