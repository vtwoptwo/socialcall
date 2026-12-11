-- SocialCall schema. Everything stored is about places.
-- Reports have no user column: they stay anonymous even for signed-in users.
-- Accounts live in Supabase Auth (email + password); a first name and circle
-- code sit in the user's own metadata, never joined to a report.
-- Calls are not stored at all: they travel over Realtime presence/broadcast.

create table public.places (
  id bigint generated always as identity primary key,
  maps_place_id text unique,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default '',
  address text not null default '',
  area text not null default '',
  lat double precision not null,
  lng double precision not null,
  run_by text not null default ''
);

create table public.reports (
  id bigint generated always as identity primary key,
  place_id bigint not null references public.places(id) on delete cascade,
  item text not null check (item in ('pads','tampons','bin','lock')),
  found text not null check (found in ('here','missing')),
  note text not null default '' check (char_length(note) <= 280),
  day date not null default current_date
);
create index reports_place_day on public.reports (place_id, day desc, id desc);

create table public.replies (
  id bigint generated always as identity primary key,
  place_id bigint not null references public.places(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 280),
  fixed_on date,
  day date not null default current_date
);
create index replies_place_day on public.replies (place_id, day desc);

alter table public.places enable row level security;
alter table public.reports enable row level security;
alter table public.replies enable row level security;

-- Anyone may read places, reports and replies.
create policy "places are public" on public.places for select to anon, authenticated using (true);
create policy "reports are public" on public.reports for select to anon, authenticated using (true);
create policy "replies are public" on public.replies for select to anon, authenticated using (true);

-- Anyone may post a report, and only with today's date (no back-dating).
create policy "anyone can report" on public.reports for insert to anon, authenticated
  with check (day = current_date);

-- Replies and new places are added by the project owner (service role) for now.

-- Sample places around West Cambridge, so the map is not empty. Not real reports.
insert into public.places (name, kind, address, area, lat, lng, run_by) values
  ('Department Library', 'Library', 'West Road', 'Toilets, first floor', 52.2019, 0.1083, 'University Library'),
  ('Sports Centre', 'Gym', 'Philippa Fawcett Drive', 'Changing rooms', 52.2077, 0.0911, 'University Sport'),
  ('Station Café', 'Café', 'Station Road', 'Customer toilet', 52.1957, 0.1310, 'Station Café'),
  ('Lecture Block B', 'Lecture theatre', 'JJ Thomson Avenue', 'Ground floor', 52.2100, 0.0928, 'Estates Division');

insert into public.reports (place_id, item, found, note, day)
select p.id, r.item, r.found, r.note, current_date - r.ago
from public.places p
join (values
  ('Department Library', 'bin', 'missing', 'No bin in any cubicle.', 11),
  ('Department Library', 'bin', 'missing', '', 9),
  ('Department Library', 'pads', 'here', '', 3),
  ('Department Library', 'tampons', 'here', '', 3),
  ('Department Library', 'pads', 'here', '', 1),
  ('Department Library', 'tampons', 'here', '', 1),
  ('Department Library', 'lock', 'here', '', 1),
  ('Department Library', 'pads', 'here', '', 0),
  ('Department Library', 'tampons', 'here', '', 0),
  ('Sports Centre', 'bin', 'missing', 'No sanitary bin in the changing rooms.', 9),
  ('Sports Centre', 'pads', 'missing', '', 9),
  ('Station Café', 'pads', 'here', 'Pads at the till, just ask.', 4),
  ('Station Café', 'tampons', 'here', '', 4),
  ('Station Café', 'bin', 'here', '', 4),
  ('Lecture Block B', 'pads', 'missing', 'Dispenser empty.', 6)
) as r(place, item, found, note, ago) on r.place = p.name;

insert into public.replies (place_id, text, day)
select id, 'Bins are ordered for every cubicle.', current_date - 3 from public.places where name = 'Department Library';
