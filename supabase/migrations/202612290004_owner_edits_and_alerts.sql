-- Confirmed owners and managers keep their own listing up to date. The name,
-- category and area stay with reviewers, so a listing cannot become another
-- business.
create function public.directory_managed() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._market_phone();
  return coalesce((select jsonb_agg(jsonb_build_object('slug', p.slug, 'name', p.name, 'area', p.area, 'landmark', p.landmark, 'address', p.address,
      'hours', p.opening_hours ->> 'text', 'phone', p.phone, 'description', p.description) order by p.name)
    from public.business_profiles p join public.business_memberships m on m.business_id = p.id
    where m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager') and p.listing_status = 'published'), '[]'::jsonb);
end $$;

create function public.directory_edit(p_slug text, p_landmark text, p_address text, p_hours text, p_phone text, p_description text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._market_phone();
  if trim(coalesce(p_phone, '')) <> '' and trim(p_phone) !~ '^\+[0-9 ]{8,20}$' then
    raise exception 'Enter the phone number with its country code, for example +263771234567.';
  end if;
  update public.business_profiles p set
    landmark = nullif(left(trim(p_landmark), 200), ''), address = nullif(left(trim(p_address), 200), ''),
    opening_hours = case when trim(coalesce(p_hours, '')) = '' then '{}'::jsonb else jsonb_build_object('text', left(trim(p_hours), 200)) end,
    phone = nullif(trim(p_phone), ''), description = nullif(left(trim(p_description), 3000), ''), updated_at = now()
  where p.slug = p_slug and p.listing_status = 'published' and exists (
    select 1 from public.business_memberships m
    where m.business_id = p.id and m.user_id = auth.uid() and m.status = 'active' and m.role in ('owner', 'manager'));
  if not found then raise exception 'You cannot change this business.' using errcode = 'PT403'; end if;
end $$;

-- How many things need this person's attention, for the badge on My items.
create function public.market_alerts() returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  perform public._market_phone();
  return (select count(*) from public.marketplace_listings l where l.status = 'published' and l.sale_type = 'auction' and (
      -- outbid while there is still time
      (l.ends_at > clock_timestamp() and l.leader_id is distinct from v_user
        and exists (select 1 from public.marketplace_bids b where b.listing_id = l.id and b.bidder_id = v_user))
      -- won, or sold to a winner who is waiting; for two weeks
      or (l.ends_at between clock_timestamp() - interval '14 days' and clock_timestamp() and l.leader_id is not null and v_user in (l.leader_id, l.seller_id))))
    + case when public._market_is_moderator() then
        (select count(*) from public.marketplace_listings l where l.status = 'pending'
          or (l.status = 'published' and exists (select 1 from public.marketplace_reports r where r.listing_id = l.id)))
        + jsonb_array_length(public.directory_review() -> 'claims') + jsonb_array_length(public.directory_review() -> 'suggestions')
      else 0 end;
end $$;

revoke all on function public.directory_managed(), public.directory_edit(text, text, text, text, text, text), public.market_alerts() from public, anon, authenticated;
grant execute on function public.directory_managed(), public.directory_edit(text, text, text, text, text, text), public.market_alerts() to authenticated;
