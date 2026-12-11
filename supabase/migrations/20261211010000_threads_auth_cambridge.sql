-- Second pass, after checking every scenario against the essay (docs/scenarios.md).
-- 1. "reports" become "reviews", the essay's word.
-- 2. "replies" were official venue answers, which cannot exist: places never sign up.
--    They become an open, moderated thread per place. Nobody's post is verified.
-- 3. Posting needs a signed-in account (spam), but no post stores who wrote it.
--    Authors can still delete their own post with a secret kept on their phone.
-- 4. Calls run on private Realtime channels that only signed-in users can join.
-- 5. Sample data is Cambridge, marked as sample.

create extension if not exists pgcrypto with schema extensions;

-- Start the sample data again.
delete from public.replies;
delete from public.reports;
delete from public.places;

alter table public.reports rename to reviews;
alter index public.reports_place_day rename to reviews_place_day;
alter policy "reports are public" on public.reviews rename to "reviews are public";
drop policy "anyone can report" on public.reviews;

alter table public.reviews
  add column delete_hash text,
  add column sample boolean not null default false;

alter table public.places
  add column image_url text not null default '';

-- Threads.
drop table public.replies;
create table public.replies (
  id bigint generated always as identity primary key,
  place_id bigint not null references public.places(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  day date not null default current_date,
  flags int not null default 0,
  hidden boolean not null default false,
  delete_hash text,
  sample boolean not null default false
);
create index replies_place_day on public.replies (place_id, day desc, id desc);
alter table public.replies enable row level security;

-- Who flagged what is stored (one flag per account per post), never who wrote it.
create table public.reply_flags (
  reply_id bigint not null references public.replies(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (reply_id, user_id)
);
alter table public.reply_flags enable row level security;

-- Reading is open to everyone. Writing needs an account, today's date, and
-- cannot set the moderation fields.
create policy "visible replies are public" on public.replies for select to anon, authenticated using (not hidden);
create policy "signed-in users post reviews" on public.reviews for insert to authenticated
  with check (day = current_date and sample = false);
create policy "signed-in users post replies" on public.replies for insert to authenticated
  with check (day = current_date and flags = 0 and hidden = false and sample = false);
create policy "signed-in users flag once" on public.reply_flags for insert to authenticated
  with check (user_id = auth.uid());

-- Three flags hide a post until the project owner looks at it.
create function public.count_flag() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.replies set flags = flags + 1, hidden = (flags + 1 >= 3) where id = new.reply_id;
  return new;
end $$;
create trigger reply_flagged after insert on public.reply_flags for each row execute function public.count_flag();

-- A flood guard that needs no identity: at most 60 reviews and 60 posts per place per day.
create function public.daily_cap() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where place_id = $1 and day = current_date', tg_table_name) into n using new.place_id;
  if n >= 60 then raise exception 'This place has had a lot of posts today. Try again tomorrow.'; end if;
  return new;
end $$;
create trigger reviews_cap before insert on public.reviews for each row execute function public.daily_cap();
create trigger replies_cap before insert on public.replies for each row execute function public.daily_cap();

-- Delete your own anonymous post: the phone keeps a random secret, the table keeps its hash.
create function public.delete_own(kind text, row_id bigint, secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h text := encode(extensions.digest(secret, 'sha256'), 'hex'); n int;
begin
  if kind = 'review' then delete from public.reviews where id = row_id and delete_hash = h;
  elsif kind = 'reply' then delete from public.replies where id = row_id and delete_hash = h;
  else return false; end if;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.delete_own(text, bigint, text) to anon, authenticated;

-- Delete your account. Reviews and posts were never linked to it, so they stay.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- Calls: only signed-in users may join the private call channels.
create policy "signed-in users receive calls" on realtime.messages for select to authenticated using (true);
create policy "signed-in users send calls" on realtime.messages for insert to authenticated with check (true);

-- Cambridge sample data. Only the William Gates Building has reviews; the
-- other places are listed with none, so nothing is said about them.
insert into public.places (name, kind, address, area, lat, lng, run_by) values
  ('William Gates Building', 'Department', '15 JJ Thomson Avenue', 'Toilets on every floor', 52.21085, 0.09162, 'Department of Computer Science and Technology'),
  ('Cambridge University Library', 'Library', 'West Road', '', 52.20529, 0.10856, 'Cambridge University Libraries'),
  ('Sidgwick Site', 'Lecture theatres', 'Sidgwick Avenue', '', 52.20125, 0.10741, 'University of Cambridge'),
  ('West Hub', 'Study and café', 'JJ Thomson Avenue', '', 52.20964, 0.08973, 'University of Cambridge'),
  ('University Sports Centre', 'Gym', 'Philippa Fawcett Drive', 'Changing rooms', 52.20891, 0.08713, 'University Sport');

insert into public.reviews (place_id, item, found, note, day, sample)
select p.id, r.item, 'here', r.note, current_date - r.ago, true
from public.places p
join (values
  ('pads', 'Free pads and tampons in the toilets.', 2),
  ('tampons', '', 2),
  ('bin', '', 2),
  ('lock', '', 2),
  ('pads', '', 0),
  ('tampons', '', 0)
) as r(item, note, ago) on true
where p.name = 'William Gates Building';

insert into public.replies (place_id, body, day, sample)
select id, 'Thank you to whoever keeps these stocked. This is how it should be everywhere.', current_date - 1, true
from public.places where name = 'William Gates Building';
