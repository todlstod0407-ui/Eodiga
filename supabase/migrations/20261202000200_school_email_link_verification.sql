-- Guides verify their school email by clicking the confirmation link Supabase emails them.
-- The app keeps its own (anonymous) session, so it asks the DB whether that email is now confirmed.
-- Dashboard: Authentication → URL Configuration → Site URL = https://eodiga-blue.vercel.app
create or replace function public.school_email_confirmed(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where lower(u.email) = lower(p_email)
      and u.email_confirmed_at is not null
      and lower(p_email) ~ '^[^@\s]+@([a-z0-9-]+\.)+(ac\.kr|edu)$'
  );
$$;

revoke all on function public.school_email_confirmed(text) from public, anon;
grant execute on function public.school_email_confirmed(text) to authenticated;

-- An application can only be stored for a school email that has been confirmed.
drop policy "insert own application" on public.guide_applications;
create policy "insert own application" on public.guide_applications
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.school_email_confirmed(school_email));
