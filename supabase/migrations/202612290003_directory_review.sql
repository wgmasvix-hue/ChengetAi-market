-- Review of business claims and suggestions, for people in public.moderators.
-- A published profile whose slug equals a listing in src/lib/businesses.ts
-- replaces that listing on the site; any other slug adds a new business.

alter table public.business_profiles add column if not exists review_note text;

create function public.directory_review() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._market_is_moderator() then raise exception 'Only reviewers can open this.' using errcode = 'PT403'; end if;
  return jsonb_build_object(
    'claims', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'profile', p.id, 'slug', p.slug, 'published', p.listing_status = 'published',
        'name', p.name, 'category', p.category, 'area', p.area, 'landmark', p.landmark, 'phone', p.phone, 'description', p.description,
        'person', jsonb_build_object('name', c.claimant_name, 'phone', c.claimant_phone), 'role', c.claimant_role,
        'phone_checked', c.phone_verified_at is not null, 'evidence', c.evidence_note) order by c.created_at)
      from public.business_claims c join public.business_profiles p on p.id = c.business_id where c.status = 'pending'), '[]'::jsonb),
    -- A claim on an unlisted business creates an empty pending profile. It is
    -- not a suggestion, even after the claim is withdrawn.
    'suggestions', coalesce((
      select jsonb_agg(jsonb_build_object('profile', p.id, 'slug', p.slug, 'name', p.name, 'category', p.category, 'area', p.area,
        'landmark', p.landmark, 'phone', p.phone, 'description', p.description,
        'from', (select '+' || regexp_replace(u.phone, '\D', '', 'g') from auth.users u where u.id = p.created_by)) order by p.created_at)
      from public.business_profiles p where p.listing_status = 'pending'
        and not exists (select 1 from public.business_claims c where c.business_id = p.id and c.status = 'pending')
        and (coalesce(p.landmark, p.phone, p.description) is not null
          or not exists (select 1 from public.business_claims c where c.business_id = p.id))), '[]'::jsonb),
    'approved', coalesce((
      select jsonb_agg(jsonb_build_object('profile', p.id, 'slug', p.slug, 'name', p.name, 'category', p.category, 'area', p.area,
        'landmark', p.landmark, 'address', p.address, 'hours', p.opening_hours ->> 'text', 'phone', p.phone, 'description', p.description,
        'confirmed', p.verification_status = 'owner_verified') order by lower(p.name))
      from public.business_profiles p where p.listing_status = 'published'), '[]'::jsonb));
end $$;

-- Publishes a pending profile, or saves changes to a published one. With
-- p_claim it also accepts that claim. With p_existing, the slug belongs to a
-- business that is already listed, and the pending record is merged into it.
create function public.directory_approve(p_profile uuid, p_claim uuid, p_slug text, p_existing boolean, p_name text, p_category text,
  p_area text, p_landmark text, p_address text, p_hours text, p_phone text, p_description text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_source public.business_profiles;
  v_target uuid;
  v_claim public.business_claims;
begin
  if not public._market_is_moderator() then raise exception 'Only reviewers can do this.' using errcode = 'PT403'; end if;
  -- One review decision at a time, so two reviewers cannot collide.
  perform pg_advisory_xact_lock(hashtextextended('directory-review', 0));
  select * into v_source from public.business_profiles where id = p_profile and listing_status in ('pending', 'published');
  if v_source.id is null then raise exception 'This was already handled. Reload the page.' using errcode = 'PT404'; end if;
  if p_claim is not null then
    select * into v_claim from public.business_claims where id = p_claim and business_id = p_profile and status = 'pending' for update;
    if v_claim.id is null then raise exception 'This claim was already handled. Reload the page.' using errcode = 'PT404'; end if;
  end if;
  if char_length(trim(coalesce(p_name, ''))) not between 2 and 120 then raise exception 'Enter the business name.'; end if;
  if trim(coalesce(p_phone, '')) <> '' and trim(p_phone) !~ '^\+[0-9 ]{8,20}$' then
    raise exception 'Enter the phone number with its country code, for example +263771234567.';
  end if;

  select id into v_target from public.business_profiles where slug = p_slug and listing_status = 'published' and id <> p_profile;
  if v_target is not null and (not p_existing or v_source.listing_status = 'published') then
    raise exception 'Another business already uses this page address. Reload the page.';
  end if;
  if v_target is not null then
    update public.business_claims c set status = 'withdrawn' where c.business_id = p_profile and c.status = 'pending' and c.id is distinct from p_claim
      and exists (select 1 from public.business_claims o where o.business_id = v_target and o.claimant_id = c.claimant_id and o.status = 'pending');
    if p_claim is not null then
      update public.business_claims set status = 'withdrawn' where business_id = v_target and claimant_id = v_claim.claimant_id and status = 'pending';
    end if;
    update public.business_claims set business_id = v_target where business_id = p_profile;
    update public.business_profiles set listing_status = 'archived', review_note = 'Merged into the existing listing.' where id = p_profile;
  end if;
  v_target := coalesce(v_target, p_profile);

  begin
    update public.business_profiles set
      slug = p_slug, name = trim(p_name), category = p_category, area = p_area,
      landmark = nullif(left(trim(p_landmark), 200), ''), address = nullif(left(trim(p_address), 200), ''),
      opening_hours = case when trim(coalesce(p_hours, '')) = '' then '{}'::jsonb else jsonb_build_object('text', left(trim(p_hours), 200)) end,
      phone = nullif(trim(p_phone), ''), whatsapp = null, description = nullif(left(trim(p_description), 3000), ''),
      verification_status = case when p_claim is not null then 'owner_verified' else verification_status end,
      listing_status = 'published', review_note = null, updated_at = now()
    where id = v_target;
  exception when unique_violation then
    raise exception 'A business with this name is already approved in this area. Choose it under "Which listing is this?".';
  end;

  if p_claim is not null then
    update public.business_claims set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid(), updated_at = now() where id = p_claim;
    insert into public.business_memberships (business_id, user_id, role, status, invited_by)
    values (v_target, v_claim.claimant_id, case when v_claim.claimant_role = 'owner' then 'owner' else 'manager' end, 'active', auth.uid())
    on conflict (business_id, user_id) do update set role = excluded.role, status = 'active', invited_by = excluded.invited_by;
  end if;
end $$;

-- Turns down a claim or suggestion, or takes an approved business down.
create function public.directory_reject(p_profile uuid, p_claim uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_note text := nullif(left(trim(p_note), 500), '');
begin
  if not public._market_is_moderator() then raise exception 'Only reviewers can do this.' using errcode = 'PT403'; end if;
  perform pg_advisory_xact_lock(hashtextextended('directory-review', 0));
  if p_claim is not null then
    update public.business_claims set status = 'rejected', reviewer_note = v_note, reviewed_at = now(), reviewed_by = auth.uid(), updated_at = now()
    where id = p_claim and business_id = p_profile and status = 'pending';
  else
    -- The slug is freed so that the business can be approved again later.
    update public.business_profiles set listing_status = case when listing_status = 'published' then 'archived' else 'rejected' end,
      slug = left(slug, 60) || '-' || left(id::text, 8), verification_status = 'unverified', review_note = v_note, updated_at = now()
    where id = p_profile and listing_status in ('pending', 'published');
  end if;
  if not found then raise exception 'This was already handled. Reload the page.' using errcode = 'PT404'; end if;
  if p_claim is null then
    update public.business_memberships set status = 'revoked' where business_id = p_profile;
    update public.business_claims set status = 'rejected', reviewer_note = v_note, reviewed_at = now(), reviewed_by = auth.uid(), updated_at = now()
    where business_id = p_profile and status = 'pending';
  end if;
end $$;

-- What happened to my own claims and suggestions.
create function public.directory_mine() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._market_phone();
  return coalesce((select jsonb_agg(jsonb_build_object('kind', x.kind, 'name', x.name, 'status', x.status, 'note', x.note,
      'slug', case when x.live then x.slug end) order by x.created_at desc)
    from (
      select 'claim' as kind, p.name, c.status, c.reviewer_note as note, p.slug, p.listing_status = 'published' as live, c.created_at
      from public.business_claims c join public.business_profiles p on p.id = c.business_id
      where c.claimant_id = auth.uid() and c.status <> 'withdrawn'
      union all
      select 'suggestion', p.name, p.listing_status, p.review_note, p.slug, p.listing_status = 'published', p.created_at
      from public.business_profiles p where p.created_by = auth.uid()
        and not exists (select 1 from public.business_claims c where c.business_id = p.id and c.claimant_id = auth.uid())
        and not (p.listing_status = 'archived' and exists (select 1 from public.business_claims c where c.claimant_id = auth.uid()) and coalesce(p.landmark, p.phone, p.description) is null)
    ) x), '[]'::jsonb);
end $$;

revoke all on function public.directory_review(), public.directory_mine(), public.directory_reject(uuid, uuid, text),
  public.directory_approve(uuid, uuid, text, boolean, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.directory_review(), public.directory_mine(), public.directory_reject(uuid, uuid, text),
  public.directory_approve(uuid, uuid, text, boolean, text, text, text, text, text, text, text, text) to authenticated;
