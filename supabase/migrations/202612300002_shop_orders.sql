-- Products and orders for confirmed businesses. Customers and businesses pay
-- and deliver between themselves. Browsers use the shop_* functions only.
alter table public.business_profiles add column delivers boolean not null default false;

create table public.business_products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 90),
  description text not null default '' check (char_length(description) <= 500),
  price numeric(12,2) not null check (price > 0 and price <= 1000000),
  photo text,
  available boolean not null default true,
  created_at timestamptz not null default now()
);
create index business_products_business_idx on public.business_products(business_id, created_at);

create table public.business_orders (
  id uuid primary key default gen_random_uuid(),
  number integer not null,
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  customer_phone text not null,
  delivery boolean not null,
  address text not null default '' check (char_length(address) <= 300),
  note text not null default '' check (char_length(note) <= 500),
  -- Copied from the products, so later price changes do not alter an order.
  items jsonb not null,
  total numeric(14,2) not null,
  status text not null default 'new' check (status in ('new', 'accepted', 'ready', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, number)
);
create index business_orders_customer_idx on public.business_orders(customer_id, created_at desc);

alter table public.business_products enable row level security;
alter table public.business_orders enable row level security;
revoke all on public.business_products, public.business_orders from anon, authenticated;

-- The published business this person runs, or an error.
create function public._shop_managed(p_slug text) returns public.business_profiles
language plpgsql stable security definer set search_path = '' as $$
declare b public.business_profiles;
begin
  perform public._market_phone();
  select p.* into b from public.business_profiles p where p.slug = p_slug and p.listing_status = 'published' and exists (
    select 1 from public.business_memberships m
    where m.business_id = p.id and m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager'));
  if b.id is null then raise exception 'You cannot change this business.' using errcode = 'PT403'; end if;
  return b;
end $$;

create function public._shop_photo(p_photo text, p_old text) returns text
language plpgsql stable set search_path = '' as $$
begin
  if p_photo is null or p_photo = '' then return null; end if;
  if p_photo is distinct from p_old and p_photo !~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.jpg$') then
    raise exception 'Add the photo again.';
  end if;
  return p_photo;
end $$;

create function public._shop_product(p public.business_products) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'price', p.price, 'photo', p.photo, 'available', p.available)
$$;

create function public._shop_order(o public.business_orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'number', o.number, 'delivery', o.delivery, 'address', o.address, 'note', o.note,
    'items', o.items, 'total', o.total, 'status', o.status, 'at', o.created_at)
$$;

-- What visitors see on a business page. Only businesses with a confirmed owner
-- can take orders.
create function public.shop_page(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('cover', b.cover_image_url, 'delivers', b.delivers,
    'products', coalesce((select jsonb_agg(public._shop_product(p) order by p.created_at) from public.business_products p where p.business_id = b.id and p.available), '[]'::jsonb))
  from public.business_profiles b
  where b.slug = p_slug and b.listing_status = 'published' and exists (
    select 1 from public.business_memberships m where m.business_id = b.id and m.status = 'active' and m.role in ('owner', 'manager'))
$$;

create function public.shop_manage(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b public.business_profiles := public._shop_managed(p_slug);
begin
  return jsonb_build_object('name', b.name, 'cover', b.cover_image_url, 'delivers', b.delivers,
    'products', coalesce((select jsonb_agg(public._shop_product(p) order by p.created_at) from public.business_products p where p.business_id = b.id), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(public._shop_order(o) || jsonb_build_object('name', o.customer_name, 'phone', o.customer_phone) order by o.number desc)
      from (select * from public.business_orders where business_id = b.id
        order by status in ('completed', 'cancelled'), number desc limit 200) o), '[]'::jsonb));
end $$;

create function public.shop_settings(p_slug text, p_delivers boolean, p_cover text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.business_profiles := public._shop_managed(p_slug);
begin
  update public.business_profiles set delivers = coalesce(p_delivers, false), cover_image_url = public._shop_photo(p_cover, b.cover_image_url), updated_at = now() where id = b.id;
end $$;

-- Adds a product, or changes one when p_id is given.
create function public.shop_save(p_slug text, p_id uuid, p_name text, p_description text, p_price numeric, p_photo text, p_available boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.business_profiles := public._shop_managed(p_slug);
  v_old public.business_products;
begin
  if char_length(trim(coalesce(p_name, ''))) not between 2 and 90 then raise exception 'Give the product a name.'; end if;
  if p_price is null or round(p_price, 2) <= 0 or p_price > 1000000 then raise exception 'Enter a price above zero.'; end if;
  if p_id is null then
    perform pg_advisory_xact_lock(hashtextextended(b.id::text, 0));
    if (select count(*) from public.business_products where business_id = b.id) >= 200 then raise exception 'You already have 200 products. Remove one first.'; end if;
    insert into public.business_products (business_id, name, description, price, photo, available)
    values (b.id, trim(p_name), left(trim(coalesce(p_description, '')), 500), round(p_price, 2), public._shop_photo(p_photo, null), coalesce(p_available, true));
    return;
  end if;
  select * into v_old from public.business_products where id = p_id and business_id = b.id for update;
  if v_old.id is null then raise exception 'This product no longer exists.' using errcode = 'PT404'; end if;
  update public.business_products set name = trim(p_name), description = left(trim(coalesce(p_description, '')), 500), price = round(p_price, 2),
    photo = public._shop_photo(p_photo, v_old.photo), available = coalesce(p_available, true) where id = p_id;
end $$;

create function public.shop_delete(p_slug text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.business_profiles := public._shop_managed(p_slug);
begin
  delete from public.business_products where id = p_id and business_id = b.id;
end $$;

-- p_items: [{"id": product, "quantity": 2}]. p_total is what the customer saw,
-- so a price that changed in the meantime is never charged silently.
create function public.shop_order(p_slug text, p_items jsonb, p_total numeric, p_name text, p_delivery boolean, p_address text, p_note text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := public._market_phone();
  v_user uuid := auth.uid();
  b public.business_profiles;
  v_lines jsonb;
  v_total numeric;
  v_number integer;
begin
  select p.* into b from public.business_profiles p where p.slug = p_slug and p.listing_status = 'published' and exists (
    select 1 from public.business_memberships m where m.business_id = p.id and m.status = 'active' and m.role in ('owner', 'manager')) for update;
  if b.id is null then raise exception 'This business is not taking orders.' using errcode = 'PT404'; end if;
  if char_length(trim(coalesce(p_name, ''))) not between 2 and 120 then raise exception 'Enter your name.'; end if;
  if p_delivery and not b.delivers then raise exception 'This business does not deliver. Choose collection.'; end if;
  if p_delivery and char_length(trim(coalesce(p_address, ''))) < 5 then raise exception 'Enter the delivery address.'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Choose at least one product.'; end if;
  if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Choose between 1 and 50 products.'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) i where coalesce(i ->> 'quantity', '') !~ '^[1-9][0-9]{0,2}$')
    or (select count(distinct i ->> 'id') from jsonb_array_elements(p_items) i) <> jsonb_array_length(p_items) then
    raise exception 'Check the quantities. Each can be from 1 to 999.';
  end if;
  select jsonb_agg(jsonb_build_object('name', p.name, 'price', p.price, 'quantity', (i ->> 'quantity')::int) order by p.created_at), sum(p.price * (i ->> 'quantity')::int)
    into v_lines, v_total
    from jsonb_array_elements(p_items) i join public.business_products p on p.id::text = i ->> 'id' and p.business_id = b.id and p.available;
  if coalesce(jsonb_array_length(v_lines), 0) <> jsonb_array_length(p_items) or v_total is distinct from p_total then
    raise exception 'A price or product has changed. Check your order again.' using errcode = 'PT409';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 1));
  if (select count(*) from public.business_orders where customer_id = v_user and status = 'new') >= 10
    or (select count(*) from public.business_orders where customer_id = v_user and created_at > now() - interval '1 day') >= 30 then
    raise exception 'You have too many open orders. Wait for a reply or cancel one.';
  end if;
  select coalesce(max(number), 0) + 1 into v_number from public.business_orders where business_id = b.id;
  insert into public.business_orders (number, business_id, customer_id, customer_name, customer_phone, delivery, address, note, items, total)
  values (v_number, b.id, v_user, trim(p_name), v_phone, coalesce(p_delivery, false), case when p_delivery then left(trim(p_address), 300) else '' end,
    left(trim(coalesce(p_note, '')), 500), v_lines, v_total);
  return v_number;
end $$;

create function public.shop_my_orders() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._market_phone();
  return coalesce((select jsonb_agg(public._shop_order(o) || jsonb_build_object('business', b.name, 'slug', b.slug, 'business_phone', b.phone) order by o.created_at desc)
    from (select * from public.business_orders where customer_id = auth.uid() order by created_at desc limit 50) o
    join public.business_profiles b on b.id = o.business_id), '[]'::jsonb);
end $$;

-- The business moves an order forward or cancels it. The customer can cancel
-- until the business accepts.
create function public.shop_set_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.business_orders;
  v_business boolean;
begin
  perform public._market_phone();
  select * into o from public.business_orders where id = p_id for update;
  v_business := exists (select 1 from public.business_memberships m
    where m.business_id = o.business_id and m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager'));
  if o.id is null or not (v_business or o.customer_id = auth.uid()) then raise exception 'You cannot change this order.' using errcode = 'PT403'; end if;
  if not coalesce((o.status = 'new' and p_status = 'cancelled')
    or (v_business and ((o.status = 'new' and p_status = 'accepted') or (o.status = 'accepted' and p_status in ('ready', 'cancelled')) or (o.status = 'ready' and p_status in ('completed', 'cancelled')))), false) then
    raise exception 'This order has already changed. Check it again.' using errcode = 'PT409';
  end if;
  update public.business_orders set status = p_status, updated_at = now() where id = p_id;
end $$;

-- New orders also count towards the number on My items.
alter function public.market_alerts() rename to _market_alerts;
create function public.market_alerts() returns integer
language sql stable security definer set search_path = '' as $$
  select public._market_alerts() + (select count(*)::int from public.business_orders o join public.business_memberships m on m.business_id = o.business_id
    where o.status = 'new' and m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager'))
$$;

-- My items shows how many new orders each business has.
create function public.shop_new_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(slug, n), '{}'::jsonb) from (
    select b.slug, count(*) as n from public.business_orders o join public.business_profiles b on b.id = o.business_id
    join public.business_memberships m on m.business_id = b.id
    where o.status = 'new' and m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager') group by b.slug) x
$$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'shop\_%' or p.proname like '\_shop\_%' or p.proname in ('market_alerts', '_market_alerts')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'shop\_%' or p.proname = 'market_alerts') loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
grant execute on function public.shop_page(text) to anon;
