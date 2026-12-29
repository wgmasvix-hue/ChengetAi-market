-- Marketplace with fixed prices and bidding. Buyers and sellers pay and hand
-- over goods themselves; no money passes through ChengetAi Market.
--
-- Clients have no direct access to these tables. Everything goes through the
-- market_* functions, so the rules cannot be skipped. Errors meant for people
-- use code P0001, or PT401/PT403/PT404 for sign-in, permission and not found.

-- price_text is replaced by a real number. No advert could be created before
-- this migration, so there is nothing to convert.
alter table public.marketplace_listings
  drop column price_text,
  add column sale_type text not null default 'fixed' check (sale_type in ('fixed', 'auction')),
  add column price numeric(10,2) not null check (price > 0 and price <= 1000000),
  add column duration_days smallint not null default 30 check (duration_days in (1, 3, 7, 30)),
  add column published_at timestamptz,
  add column ends_at timestamptz,
  add column current_bid numeric(10,2),
  add column bid_count integer not null default 0,
  add column leader_id uuid references auth.users(id) on delete set null,
  add column review_note text,
  drop constraint marketplace_listings_description_check,
  add constraint marketplace_listings_description_check check (char_length(description) between 10 and 2000),
  add constraint marketplace_auctions_are_products check (sale_type = 'fixed' or listing_type = 'product');

create table public.marketplace_bids (
  id bigint generated always as identity primary key,
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  bidder_id uuid not null references auth.users(id) on delete cascade,
  bidder_name text not null check (char_length(trim(bidder_name)) between 2 and 120),
  amount numeric(10,2) not null check (amount > 0),
  -- true once the seller has moved on because this winner did not buy
  passed boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index marketplace_bids_listing_idx on public.marketplace_bids (listing_id, amount desc);
create index marketplace_bids_bidder_idx on public.marketplace_bids (bidder_id);

create table public.marketplace_reports (
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  primary key (listing_id, reporter_id)
);

-- Used to stop one account collecting every seller's number.
create table public.marketplace_contact_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- People who approve adverts. Add rows from the Supabase SQL editor only.
create table public.moderators (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.marketplace_bids enable row level security;
alter table public.marketplace_reports enable row level security;
alter table public.marketplace_contact_views enable row level security;
alter table public.moderators enable row level security;
revoke all on public.marketplace_listings, public.marketplace_bids, public.marketplace_reports,
  public.marketplace_contact_views, public.moderators from anon, authenticated;

-- Helpers ---------------------------------------------------------------------

create function public._market_phone() returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_phone text;
begin
  select '+' || regexp_replace(u.phone, '\D', '', 'g') into v_phone
  from auth.users u where u.id = auth.uid() and u.phone_confirmed_at is not null;
  if v_phone is null then
    raise exception 'Sign in with your phone number first.' using errcode = 'PT401';
  end if;
  return v_phone;
end $$;

create function public._market_is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators where user_id = auth.uid())
$$;

-- The next bid must beat the current one by a step that grows with the price.
create function public._market_minimum_bid(l public.marketplace_listings) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when l.current_bid is null then l.price
    when l.current_bid < 20 then l.current_bid + 0.50
    when l.current_bid < 100 then l.current_bid + 1
    when l.current_bid < 500 then l.current_bid + 5
    else l.current_bid + 10
  end
$$;

-- What everyone may see. It never includes user ids or phone numbers.
create function public._market_card(l public.marketplace_listings) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'title', l.title, 'listing_type', l.listing_type, 'category', l.category,
    'area', l.area, 'landmark', l.landmark, 'condition', l.condition, 'photos', l.image_urls,
    'sale_type', l.sale_type, 'price', l.price, 'current_bid', l.current_bid, 'bid_count', l.bid_count,
    'seller_name', l.seller_name, 'status', l.status, 'duration_days', l.duration_days,
    'open', l.status = 'published' and l.ends_at > clock_timestamp(),
    'seconds_left', case when l.status = 'published'
      then greatest(0, floor(extract(epoch from l.ends_at - clock_timestamp())))::bigint end)
$$;

create function public._market_contact(p_user uuid, p_listing uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', b.bidder_name, 'phone', '+' || regexp_replace(u.phone, '\D', '', 'g'), 'amount', b.amount)
  from public.marketplace_bids b join auth.users u on u.id = b.bidder_id
  where b.listing_id = p_listing and b.bidder_id = p_user and not b.passed
  order by b.amount desc limit 1
$$;

-- Browsing --------------------------------------------------------------------

create function public.market_browse(p_query text default '', p_category text default '', p_area text default '',
  p_sale text default '', p_sort text default 'new', p_offset integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public._market_card(page.x) order by page.n), '[]'::jsonb) from (
      select m as x, row_number() over (order by
        case when p_sort = 'ending' then m.ends_at end asc,
        case when p_sort = 'low' then coalesce(m.current_bid, m.price) end asc,
        m.published_at desc, m.id) as n
      from public.marketplace_listings m
      where m.status = 'published' and m.ends_at > clock_timestamp()
        and (p_category = '' or m.category = p_category)
        and (p_area = '' or m.area = p_area)
        and (p_sale = '' or m.sale_type = p_sale)
        and not exists (
          select 1 from unnest(string_to_array(lower(trim(left(p_query, 100))), ' ')) word
          where position(word in lower(m.title || ' ' || m.category || ' ' || m.description)) = 0)
      order by n limit 25 offset greatest(p_offset, 0)
  ) page
$$;

create function public.market_listing(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  l public.marketplace_listings;
  v_user uuid := auth.uid();
  v_ended boolean;
begin
  select * into l from public.marketplace_listings where id = p_id;
  if l.id is null or (l.status in ('pending', 'rejected', 'removed') and l.seller_id is distinct from v_user and not public._market_is_moderator()) then
    raise exception 'This item was not found.' using errcode = 'PT404';
  end if;
  v_ended := l.status = 'sold' or (l.status = 'published' and l.ends_at <= clock_timestamp());
  return public._market_card(l) || jsonb_build_object(
    'description', l.description,
    'minimum_bid', public._market_minimum_bid(l),
    'review_note', case when l.seller_id = v_user then l.review_note end,
    'is_seller', coalesce(l.seller_id = v_user, false),
    'is_leading', coalesce(l.leader_id = v_user, false),
    'has_bid', exists (select 1 from public.marketplace_bids b where b.listing_id = l.id and b.bidder_id = v_user),
    'winner', case when l.seller_id = v_user and v_ended and l.sale_type = 'auction' then public._market_contact(l.leader_id, l.id) end,
    -- Bidders are numbered in the order they joined, never named.
    'bids', coalesce((
      select jsonb_agg(jsonb_build_object('amount', h.amount, 'at', h.created_at, 'bidder', h.number, 'you', coalesce(h.bidder_id = v_user, false)) order by h.amount desc)
      from (select b.*, dense_rank() over (order by f.first_id) as number
        from public.marketplace_bids b
        join (select bidder_id, min(id) as first_id from public.marketplace_bids where listing_id = l.id group by bidder_id) f using (bidder_id)
        where b.listing_id = l.id and not b.passed order by b.amount desc limit 20) h), '[]'::jsonb));
end $$;

-- Selling ---------------------------------------------------------------------

create function public.market_create(p_title text, p_listing_type text, p_category text, p_description text,
  p_sale_type text, p_price numeric, p_days integer, p_area text, p_landmark text, p_condition text,
  p_seller_name text, p_photos text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := public._market_phone();
  v_user uuid := auth.uid();
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.marketplace_listings where seller_id = v_user
      and (status = 'pending' or (status = 'published' and ends_at > now()))) >= 20 then
    raise exception 'You already have 20 open items. Mark one as sold or remove it first.';
  end if;
  if coalesce(cardinality(p_photos), 0) > 5 or exists (
    select 1 from unnest(p_photos) p where p is null or p !~ ('^' || v_user::text || '/[0-9a-f-]{36}\.jpg$')) then
    raise exception 'Add up to 5 photos.';
  end if;
  if p_sale_type = 'auction' and coalesce(p_days, 0) not in (1, 3, 7) then
    raise exception 'Choose how long bidding stays open.';
  end if;
  insert into public.marketplace_listings (seller_id, seller_name, seller_phone, listing_type, title, category,
    description, sale_type, price, duration_days, area, landmark, condition, image_urls)
  values (v_user, trim(p_seller_name), v_phone, p_listing_type, trim(p_title), p_category, trim(p_description),
    p_sale_type, round(p_price, 2), case when p_sale_type = 'auction' then p_days else 30 end, p_area,
    nullif(left(trim(p_landmark), 180), ''), nullif(left(trim(p_condition), 120), ''), coalesce(p_photos, '{}'))
  returning id into v_id;
  return v_id;
end $$;

-- The seller marks an item sold, or takes it down.
create function public.market_close(p_id uuid, p_sold boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._market_phone();
  update public.marketplace_listings set status = case when p_sold then 'sold' else 'removed' end
  where id = p_id and seller_id = auth.uid() and (status = 'published' or (status = 'pending' and not p_sold));
  if not found then raise exception 'You cannot change this item.' using errcode = 'PT403'; end if;
end $$;

-- After bidding ends, the seller can move on from a winner who does not buy.
create function public.market_next_bidder(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.marketplace_listings;
begin
  perform public._market_phone();
  select * into l from public.marketplace_listings where id = p_id and seller_id = auth.uid() for update;
  if l.id is null or l.sale_type <> 'auction' or l.status <> 'published' or l.ends_at > clock_timestamp() or l.leader_id is null then
    raise exception 'There is no winner to change.' using errcode = 'PT403';
  end if;
  update public.marketplace_bids set passed = true where listing_id = l.id and bidder_id = l.leader_id;
  update public.marketplace_listings m set (leader_id, current_bid) = (
    select b.bidder_id, b.amount from public.marketplace_bids b
    where b.listing_id = l.id and not b.passed order by b.amount desc limit 1)
  where m.id = l.id;
end $$;

-- Bidding ---------------------------------------------------------------------

create function public.market_bid(p_id uuid, p_amount numeric, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  l public.marketplace_listings;
  v_minimum numeric;
begin
  perform public._market_phone();
  -- The row lock makes simultaneous bids wait for each other, and the clock is
  -- read after the wait, so a late bid cannot slip in.
  select * into l from public.marketplace_listings where id = p_id for update;
  if l.id is null or l.status <> 'published' or l.sale_type <> 'auction' then
    raise exception 'This item is not open for bids.' using errcode = 'PT404';
  end if;
  if l.ends_at <= clock_timestamp() then raise exception 'Bidding has ended.'; end if;
  if l.seller_id = auth.uid() then raise exception 'You cannot bid on your own item.'; end if;
  if l.leader_id = auth.uid() then raise exception 'You already have the highest bid.'; end if;
  v_minimum := public._market_minimum_bid(l);
  if p_amount is null or p_amount <> round(p_amount, 2) or p_amount < v_minimum then
    raise exception 'Bid at least US$%.', to_char(v_minimum, 'FM9999990.00');
  end if;
  if p_amount > 1000000 then raise exception 'That bid is too high.'; end if;
  if char_length(trim(coalesce(p_name, ''))) not between 2 and 120 then raise exception 'Enter your name.'; end if;

  insert into public.marketplace_bids (listing_id, bidder_id, bidder_name, amount) values (l.id, auth.uid(), trim(p_name), p_amount);
  update public.marketplace_listings set
    current_bid = p_amount, leader_id = auth.uid(), bid_count = bid_count + 1,
    -- A bid in the last two minutes gives others two more minutes to answer.
    ends_at = greatest(ends_at, clock_timestamp() + interval '2 minutes')
  where id = l.id;
end $$;

-- Contact, reports, my items --------------------------------------------------

create function public.market_contact(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.marketplace_listings;
begin
  perform public._market_phone();
  select * into l from public.marketplace_listings where id = p_id;
  if l.id is null or not ((l.status = 'published' and l.ends_at > clock_timestamp())
      or (l.status in ('published', 'sold') and l.leader_id is not distinct from auth.uid())) then
    raise exception 'This seller can no longer be contacted here.' using errcode = 'PT404';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 1));
  if not exists (select 1 from public.marketplace_contact_views where user_id = auth.uid() and listing_id = l.id) then
    if (select count(*) from public.marketplace_contact_views where user_id = auth.uid() and created_at > now() - interval '1 day') >= 30 then
      raise exception 'You have viewed many sellers today. Please try again tomorrow.';
    end if;
    insert into public.marketplace_contact_views (user_id, listing_id) values (auth.uid(), l.id);
  end if;
  return jsonb_build_object('name', l.seller_name, 'phone', l.seller_phone);
end $$;

create function public.market_report(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._market_phone();
  if char_length(trim(coalesce(p_reason, ''))) not between 3 and 500 then raise exception 'Tell us what is wrong.'; end if;
  if not exists (select 1 from public.marketplace_listings where id = p_id and status in ('published', 'sold')) then
    raise exception 'This item was not found.' using errcode = 'PT404';
  end if;
  insert into public.marketplace_reports (listing_id, reporter_id, reason) values (p_id, auth.uid(), trim(p_reason))
  on conflict (listing_id, reporter_id) do update set reason = excluded.reason, created_at = now();
end $$;

create function public.market_mine() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._market_phone();
  return jsonb_build_object(
    'selling', coalesce((select jsonb_agg(public._market_card(l) || jsonb_build_object('review_note', l.review_note) order by l.created_at desc)
      from public.marketplace_listings l where l.seller_id = auth.uid() and l.status <> 'removed'), '[]'::jsonb),
    'bidding', coalesce((select jsonb_agg(public._market_card(l) || jsonb_build_object('is_leading', coalesce(l.leader_id = auth.uid(), false)) order by l.ends_at desc)
      from public.marketplace_listings l where l.status in ('published', 'sold')
        and exists (select 1 from public.marketplace_bids b where b.listing_id = l.id and b.bidder_id = auth.uid())), '[]'::jsonb));
end $$;

-- Moderation ------------------------------------------------------------------

create function public.market_session() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('phone', public._market_phone(), 'is_moderator', public._market_is_moderator())
$$;

create function public.market_review() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._market_is_moderator() then raise exception 'Only reviewers can open this.' using errcode = 'PT403'; end if;
  return coalesce((select jsonb_agg(public._market_card(l) || jsonb_build_object('description', l.description, 'seller_phone', l.seller_phone,
      'reports', (select coalesce(jsonb_agg(r.reason), '[]'::jsonb) from public.marketplace_reports r where r.listing_id = l.id)) order by l.created_at)
    from public.marketplace_listings l
    where l.status = 'pending' or (l.status = 'published' and exists (select 1 from public.marketplace_reports r where r.listing_id = l.id))), '[]'::jsonb);
end $$;

-- Approving starts the clock, so waiting for review never shortens bidding.
-- Approving a reported item clears its reports.
create function public.market_moderate(p_id uuid, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare l public.marketplace_listings;
begin
  if not public._market_is_moderator() then raise exception 'Only reviewers can do this.' using errcode = 'PT403'; end if;
  select * into l from public.marketplace_listings where id = p_id and status in ('pending', 'published') for update;
  if l.id is null then raise exception 'This item was not found.' using errcode = 'PT404'; end if;
  if not p_approve then
    update public.marketplace_listings set status = 'rejected', review_note = nullif(left(trim(p_note), 500), '') where id = l.id;
  elsif l.status = 'pending' then
    update public.marketplace_listings set status = 'published', published_at = now(), ends_at = now() + make_interval(days => l.duration_days) where id = l.id;
  end if;
  delete from public.marketplace_reports where listing_id = l.id;
end $$;

-- Only these functions can be called, and only market_browse and market_listing
-- without signing in.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'market\_%' or p.proname like '\_market\_%')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text like 'market\_%' then execute format('grant execute on function %s to authenticated', f); end if;
    if f::text like 'market\_browse(%' or f::text like 'market\_listing(%' then execute format('grant execute on function %s to anon', f); end if;
  end loop;
end $$;

-- Photos ----------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy "sellers upload photos to their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
