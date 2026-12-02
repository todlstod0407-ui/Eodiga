-- Guides can always read their own profile row (even while inactive).
create policy "guide reads own profile" on public.guides
  for select to authenticated using (user_id = (select auth.uid()));

-- Travelers can read their own pass reservations (so a pass survives app restarts).
grant select on public.pass_reservations to authenticated;
create policy "read own passes" on public.pass_reservations
  for select to authenticated using (user_id = (select auth.uid()));

-- For a guide: does a traveler they are chatting with hold a pass? (contact sharing unlocks)
-- Only answers for travelers who are in a thread with the calling guide.
create or replace function public.traveler_has_pass(p_traveler uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.pass_reservations p where p.user_id = p_traveler)
     and exists (
       select 1 from public.messages m
       join public.guides g on g.id = m.guide_id
       where m.traveler_id = p_traveler and g.user_id = (select auth.uid())
     );
$$;
revoke all on function public.traveler_has_pass(uuid) from public, anon;
grant execute on function public.traveler_has_pass(uuid) to authenticated;

-- Admin helper, run from the SQL editor: turns an application into a live guide profile.
--   select approve_guide_application(<application id>);
create or replace function public.approve_guide_application(p_id bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.guide_applications;
  new_id uuid;
begin
  select * into a from public.guide_applications where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'application % not found or not pending', p_id;
  end if;
  insert into public.guides (name, university, major, verified, languages, area, bio, rating, hangouts, user_id)
  values (a.name, a.university, a.major, true, a.languages, a.area, a.bio, null, 0, a.user_id)
  returning id into new_id;
  update public.guide_applications set status = 'approved' where id = p_id;
  return new_id;
end;
$$;
revoke all on function public.approve_guide_application(bigint) from public, anon, authenticated;
