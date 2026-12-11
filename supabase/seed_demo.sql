-- Demo data for filming and the presentation. Every row is marked sample = true,
-- and the app labels sample reviews as such.
-- Remove it all with:
--   delete from public.replies where sample; delete from public.reviews where sample;
-- (that also removes the William Gates Building samples from the first seed).
-- Re-running this file adds the rows again; clear first.

insert into public.reviews (place_id, item, found, note, day, sample)
select p.id, v.item, v.found, v.note, current_date - v.ago, true
from (values
  -- University Library: pads stocked, tampons missing for a few days
  ('Cambridge University Library', 'pads',    'here',    '', 6),
  ('Cambridge University Library', 'tampons', 'here',    '', 6),
  ('Cambridge University Library', 'tampons', 'missing', 'Tampon dispenser on the ground floor is empty.', 3),
  ('Cambridge University Library', 'tampons', 'missing', '', 1),
  ('Cambridge University Library', 'pads',    'here',    '', 1),
  ('Cambridge University Library', 'lock',    'here',    '', 1),
  -- Sidgwick Site: the bin was missing, then fixed
  ('Sidgwick Site', 'bin',     'missing', 'No sanitary bin in the second cubicle.', 9),
  ('Sidgwick Site', 'bin',     'here',    'Bins are back in every cubicle.', 2),
  ('Sidgwick Site', 'pads',    'here',    '', 2),
  ('Sidgwick Site', 'tampons', 'here',    '', 2),
  -- West Hub: well stocked
  ('West Hub', 'pads',    'here', 'Free pads and tampons by the sinks.', 4),
  ('West Hub', 'tampons', 'here', '', 4),
  ('West Hub', 'bin',     'here', '', 4),
  ('West Hub', 'lock',    'here', '', 0),
  ('West Hub', 'pads',    'here', '', 0),
  -- University Sports Centre: stocked
  ('University Sports Centre', 'pads',    'here', 'Basket of products in the changing rooms.', 5),
  ('University Sports Centre', 'tampons', 'here', '', 5),
  ('University Sports Centre', 'bin',     'here', '', 1),
  -- Wilberforce Road: missing products in the pavilion
  ('Wilberforce Road Sports Ground', 'pads',    'missing', 'Nothing in the pavilion toilets on match day.', 2),
  ('Wilberforce Road Sports Ground', 'tampons', 'missing', '', 2),
  ('Wilberforce Road Sports Ground', 'bin',     'here',    '', 2),
  -- Goldie Boathouse: nothing yet
  ('Goldie Boathouse', 'pads',    'missing', 'No products and no bin after early outings.', 1),
  ('Goldie Boathouse', 'tampons', 'missing', '', 1),
  ('Goldie Boathouse', 'bin',     'missing', '', 1),
  -- Ice Arena: partly stocked
  ('Cambridge Ice Arena', 'pads',    'here',    '', 3),
  ('Cambridge Ice Arena', 'tampons', 'missing', 'Pads at reception, no tampons.', 3),
  ('Cambridge Ice Arena', 'lock',    'here',    '', 3),
  -- William Gates Building: a few more recent ones
  ('William Gates Building', 'pads',    'here', '', 0),
  ('William Gates Building', 'tampons', 'here', '', 0)
) as v(place, item, found, note, ago)
join public.places p on p.name = v.place;

insert into public.replies (place_id, body, day, sample)
select p.id, v.body, current_date - v.ago, true
from (values
  ('William Gates Building', 'Thank you to whoever restocks these. It makes a real difference on long lab days.', 2),
  ('William Gates Building', 'The dispenser on the first floor is free too, not just the ground floor.', 1),
  ('Cambridge University Library', 'Has anyone told the library? The tampon slot has been empty since Monday.', 2),
  ('Cambridge University Library', 'Reported it at the front desk. They said facilities would look at it this week.', 1),
  ('Sidgwick Site', 'Bins are back. Thanks to the faculty for sorting it quickly.', 2),
  ('West Hub', 'Best stocked toilets in West Cambridge. More places should copy this.', 3),
  ('University Sports Centre', 'The basket in the changing rooms is great before training.', 4),
  ('Wilberforce Road Sports Ground', 'Match days are the worst time to have nothing here. Could the club ask the ground?', 1),
  ('Goldie Boathouse', 'Early outings and nothing in the toilets. Has anyone raised it with the boat club committee?', 1),
  ('Goldie Boathouse', 'Raising it at the next committee meeting.', 0),
  ('Cambridge Ice Arena', 'Reception had pads when I asked. Tampons would help for longer sessions.', 2)
) as v(place, body, ago)
join public.places p on p.name = v.place;
