-- Only University of Cambridge email addresses can have an account, and only
-- verified ones can post, flag or join calls.
-- Accepted: name@cam.ac.uk and name@<department or college>.cam.ac.uk.

create function public.is_cam_email(email text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(email ~* '^[^@\s]+@([a-z0-9-]+\.)*cam\.ac\.uk$', false)
$$;

-- Refuse sign-ups (and email changes) from any other domain.
create function public.only_cam_emails() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_cam_email(new.email) then
    raise exception 'SocialCall is for University of Cambridge accounts. Use your @cam.ac.uk email.';
  end if;
  return new;
end $$;
create trigger only_cam_emails before insert or update of email on auth.users
  for each row execute function public.only_cam_emails();

-- True when the signed-in account has a Cambridge email it has confirmed.
create function public.is_verified_cam() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and public.is_cam_email(u.email)
  )
$$;
grant execute on function public.is_verified_cam() to authenticated;

drop policy "signed-in users post reviews" on public.reviews;
create policy "verified Cambridge accounts post reviews" on public.reviews for insert to authenticated
  with check (public.is_verified_cam() and day = current_date and sample = false);

drop policy "signed-in users post replies" on public.replies;
create policy "verified Cambridge accounts post replies" on public.replies for insert to authenticated
  with check (public.is_verified_cam() and day = current_date and flags = 0 and hidden = false and sample = false);

drop policy "signed-in users flag once" on public.reply_flags;
create policy "verified Cambridge accounts flag once" on public.reply_flags for insert to authenticated
  with check (public.is_verified_cam() and user_id = auth.uid());

drop policy "signed-in users receive calls" on realtime.messages;
drop policy "signed-in users send calls" on realtime.messages;
create policy "verified Cambridge accounts receive calls" on realtime.messages for select to authenticated using (public.is_verified_cam());
create policy "verified Cambridge accounts send calls" on realtime.messages for insert to authenticated with check (public.is_verified_cam());
