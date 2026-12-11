-- "Something else": a review can name any other item (soap, a hook on the
-- door, a mirror). It never changes a place's status, which follows only
-- pads, tampons, bins and locks.
alter table public.reviews drop constraint reports_item_check;
alter table public.reviews add constraint reviews_item_check
  check (item in ('pads','tampons','bin','lock','other'));
alter table public.reviews add column label text not null default ''
  check (char_length(label) <= 40 and (item <> 'other' or char_length(btrim(label)) >= 2));
