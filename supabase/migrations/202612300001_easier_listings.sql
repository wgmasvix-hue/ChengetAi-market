-- A description is optional: a photo, a title and a price are enough to post.
alter table public.marketplace_listings
  drop constraint marketplace_listings_description_check,
  add constraint marketplace_listings_description_check check (char_length(description) <= 2000);
