-- Interests are now Korean everyday-culture themes, stored as stable ids (labels live in the app).
update public.guides set interests = case name
  when 'Minji'   then '{pocha,market,kpop}'::text[]
  when 'Junho'   then '{tradition,homefood,outdoors}'::text[]
  when 'Seoyeon' then '{kpop,campus,jjimjil}'::text[]
  when 'Dohun'   then '{market,pocha,outdoors}'::text[]
  else '{}'::text[] end;

alter table public.guides
  add constraint guides_interests_valid
  check (interests <@ array['pocha','market','homefood','campus','jjimjil','tradition','kpop','outdoors']::text[]);

-- Applicants pick up to 3 themes they can share.
alter table public.guide_applications
  add column interests text[] not null default '{}',
  add constraint guide_applications_interests_valid
  check (interests <@ array['pocha','market','homefood','campus','jjimjil','tradition','kpop','outdoors']::text[]
         and cardinality(interests) <= 3);

-- Approval now copies the chosen themes onto the guide profile.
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
  insert into public.guides (name, university, major, verified, languages, interests, area, bio, rating, hangouts, user_id)
  values (a.name, a.university, a.major, true, a.languages, a.interests, a.area, a.bio, null, 0, a.user_id)
  returning id into new_id;
  update public.guide_applications set status = 'approved' where id = p_id;
  return new_id;
end;
$$;
revoke all on function public.approve_guide_application(bigint) from public, anon, authenticated;
