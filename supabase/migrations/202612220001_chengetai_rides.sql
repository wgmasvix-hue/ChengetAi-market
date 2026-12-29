-- ChengetAi Rides foundation
-- Apply through the Supabase SQL editor before enabling live booking.
create extension if not exists pgcrypto;

create table if not exists public.ride_driver_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null,
  phone text not null,
  vehicle_type text not null default 'tuk_tuk' check (vehicle_type in ('tuk_tuk','motorcycle','car')),
  operating_areas text[] not null default '{}',
  verification_status text not null default 'pending' check (verification_status in ('pending','approved','rejected','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  passenger_id uuid not null references auth.users(id) on delete cascade,
  service_type text not null default 'passenger' check (service_type in ('passenger','delivery')),
  pickup_area text not null,
  pickup_landmark text not null,
  destination_area text not null,
  destination_landmark text not null,
  passenger_count smallint not null default 1 check (passenger_count between 1 and 3),
  proposed_fare numeric(10,2) not null check (proposed_fare > 0),
  currency text not null default 'USD' check (currency in ('USD','ZWG')),
  contact_phone text not null,
  status text not null default 'requested' check (status in ('requested','offered','accepted','driver_arriving','in_progress','completed','cancelled','disputed')),
  assigned_driver_id uuid references public.ride_driver_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ride_fare_offers (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.ride_requests(id) on delete cascade,
  driver_id uuid not null references public.ride_driver_profiles(id) on delete cascade,
  offered_fare numeric(10,2) not null check (offered_fare > 0),
  message text,
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  created_at timestamptz not null default now(),
  unique (ride_id, driver_id)
);

create index if not exists ride_requests_status_created_idx on public.ride_requests(status, created_at desc);
create index if not exists ride_requests_pickup_idx on public.ride_requests(pickup_area);
create index if not exists ride_fare_offers_ride_idx on public.ride_fare_offers(ride_id, created_at);

alter table public.ride_driver_profiles enable row level security;
alter table public.ride_requests enable row level security;
alter table public.ride_fare_offers enable row level security;

-- Drivers can create and view only their own application/profile.
create policy "drivers read own profile" on public.ride_driver_profiles
 for select to authenticated using (user_id = auth.uid());
create policy "drivers create own profile" on public.ride_driver_profiles
 for insert to authenticated with check (user_id = auth.uid() and verification_status = 'pending');
create policy "drivers update own pending profile" on public.ride_driver_profiles
 for update to authenticated using (user_id = auth.uid() and verification_status = 'pending')
 with check (user_id = auth.uid() and verification_status = 'pending');

-- Passengers can create requests and read only their own requests.
create policy "passengers create own ride requests" on public.ride_requests
 for insert to authenticated with check (passenger_id = auth.uid() and status = 'requested' and assigned_driver_id is null);
create policy "passengers read own ride requests" on public.ride_requests
 for select to authenticated using (passenger_id = auth.uid());

-- Approved drivers may see unassigned open requests in their declared service areas.
create policy "approved drivers see available requests" on public.ride_requests
 for select to authenticated using (
   status in ('requested','offered') and assigned_driver_id is null
   and exists (
     select 1 from public.ride_driver_profiles d
     where d.user_id = auth.uid()
       and d.verification_status = 'approved'
       and pickup_area = any(d.operating_areas)
   )
 );

-- Offer rows are visible to the passenger who owns the ride and the offering driver.
create policy "passengers and drivers read ride offers" on public.ride_fare_offers
 for select to authenticated using (
   exists (select 1 from public.ride_requests r where r.id = ride_id and r.passenger_id = auth.uid())
   or exists (select 1 from public.ride_driver_profiles d where d.id = driver_id and d.user_id = auth.uid())
 );
create policy "approved drivers submit offers" on public.ride_fare_offers
 for insert to authenticated with check (
   status = 'pending'
   and exists (
     select 1 from public.ride_driver_profiles d
     join public.ride_requests r on r.id = ride_id
     where d.id = driver_id and d.user_id = auth.uid()
       and d.verification_status = 'approved'
       and r.status in ('requested','offered')
       and r.assigned_driver_id is null
       and r.pickup_area = any(d.operating_areas)
   )
 );

-- Status transitions, accepting offers, dispatch and trip completion must be
-- implemented through trusted server-side functions after identity and safety checks.
