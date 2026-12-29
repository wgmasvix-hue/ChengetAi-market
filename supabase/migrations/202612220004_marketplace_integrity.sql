-- Keep marketplace modification timestamps trustworthy.
create or replace function public.set_marketplace_listing_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists marketplace_listings_updated_at on public.marketplace_listings;
create trigger marketplace_listings_updated_at
before update on public.marketplace_listings
for each row execute function public.set_marketplace_listing_updated_at();

-- Do not allow clients to alter seller identity or publication status through
-- the existing pending-listing update policy. Recreate that policy narrowly.
drop policy if exists "sellers can edit own pending marketplace listings" on public.marketplace_listings;
create policy "sellers can edit own pending marketplace listings"
  on public.marketplace_listings for update to authenticated
  using (seller_id = auth.uid() and status = 'pending')
  with check (seller_id = auth.uid() and status = 'pending');

-- Sellers may not delete listings directly; removal is a moderation action.
drop policy if exists "sellers can delete own marketplace listings" on public.marketplace_listings;
