-- ChengetAi Market local marketplace listings
create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_name text not null,
  seller_phone text not null,
  listing_type text not null check (listing_type in ('product','service')),
  title text not null check (char_length(title) between 4 and 90),
  category text not null,
  description text not null check (char_length(description) between 25 and 5000),
  price_text text not null,
  area text not null,
  landmark text,
  condition text,
  quantity text,
  image_urls text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','published','rejected','sold','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketplace_listings_public_idx
  on public.marketplace_listings(status, created_at desc);
create index if not exists marketplace_listings_category_area_idx
  on public.marketplace_listings(category, area);

alter table public.marketplace_listings enable row level security;

-- Published adverts are visible to everyone, including signed-out visitors.
create policy "anyone can view published marketplace listings"
  on public.marketplace_listings for select
  using (status = 'published');

-- Sellers can view all of their own adverts, including those awaiting review.
create policy "sellers can view own marketplace listings"
  on public.marketplace_listings for select to authenticated
  using (seller_id = auth.uid());

-- Signed-in sellers can submit new adverts; moderation is always required.
create policy "sellers can submit pending marketplace listings"
  on public.marketplace_listings for insert to authenticated
  with check (seller_id = auth.uid() and status = 'pending');

-- Sellers may edit their own pending adverts. Published advert edits should
-- be moderated via a trusted server-side workflow.
create policy "sellers can edit own pending marketplace listings"
  on public.marketplace_listings for update to authenticated
  using (seller_id = auth.uid() and status = 'pending')
  with check (seller_id = auth.uid() and status = 'pending');

-- No client-side policy permits sellers to publish, delete, or change moderation status.
