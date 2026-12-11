-- People can add a place that isn't listed yet, and attach one photo to a review.
-- As everywhere else, nothing records who added the place or took the photo.

alter table public.places add column added_by_users boolean not null default false;

create policy "verified Cambridge accounts add places" on public.places for insert to authenticated
  with check (public.is_verified_cam() and added_by_users and char_length(name) between 2 and 120
              and lat between -90 and 90 and lng between -180 and 180);

alter table public.reviews add column photo_url text not null default ''
  check (photo_url = '' or photo_url like 'https://%');

-- Photos of the place (a dispenser, a bin), never of people. Public to read,
-- only verified Cambridge accounts can upload, 4 MB images at most.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 4194304, array['image/jpeg', 'image/png', 'image/heic'])
on conflict (id) do nothing;

create policy "review photos are public" on storage.objects for select to anon, authenticated
  using (bucket_id = 'review-photos');
create policy "verified Cambridge accounts upload review photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and public.is_verified_cam());
