-- Eodiga schema (Supabase project `eodiga`, migration `eodiga_init`).
-- Dashboard settings this also needs (not settable via SQL):
--   * Authentication → Sign In / Providers: enable "Allow anonymous sign-ins"
--   * Authentication → Emails → Magic Link template: include {{ .Token }} (6-digit code)

create table public.guides (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  age int,
  university text not null,
  major text,
  verified boolean not null default false,
  languages text[] not null default '{}',
  interests text[] not null default '{}',
  area text,
  bio text,
  favorite_spots text[] not null default '{}',
  rating numeric(2,1) default 5.0,
  hangouts int not null default 0,
  avatar_color text default '#AECBFA',
  active boolean not null default true,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.guide_applications (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  school_email text not null,
  university text not null,
  major text,
  languages text[] not null default '{}',
  area text,
  bio text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.waitlist (
  email text primary key,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.pass_reservations (
  id bigserial primary key,
  user_id uuid not null default auth.uid(),
  email text,
  plan text not null check (plan in ('day','three','week')),
  price_usd int not null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id bigserial primary key,
  traveler_id uuid not null default auth.uid(),
  guide_id uuid not null references public.guides(id) on delete cascade,
  sender text not null check (sender in ('traveler','guide')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_thread_idx on public.messages (traveler_id, guide_id, created_at);
create index messages_guide_idx on public.messages (guide_id);
create index guides_user_idx on public.guides (user_id);

create table public.events (
  id bigserial primary key,
  user_id uuid default auth.uid(),
  session_id text,
  event text not null,
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index events_event_idx on public.events (event);

-- privileges: start from nothing, then grant only what the app uses (RLS below restricts rows)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.guides to anon, authenticated;
grant select, insert on public.guide_applications to authenticated;
grant insert on public.waitlist to authenticated;
grant insert on public.pass_reservations to authenticated;
grant select, insert on public.messages to authenticated;
grant insert on public.events to anon, authenticated;
grant usage on all sequences in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

alter table public.guides enable row level security;
alter table public.guide_applications enable row level security;
alter table public.waitlist enable row level security;
alter table public.pass_reservations enable row level security;
alter table public.messages enable row level security;
alter table public.events enable row level security;

create policy "guides are public" on public.guides for select to anon, authenticated using (active);

create policy "insert own application" on public.guide_applications
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "read own application" on public.guide_applications
  for select to authenticated using (user_id = (select auth.uid()));

create policy "join waitlist" on public.waitlist
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "reserve pass" on public.pass_reservations
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "log events" on public.events
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));

create policy "read messages" on public.messages
  for select to authenticated using (
    traveler_id = (select auth.uid())
    or exists (select 1 from public.guides g where g.id = guide_id and g.user_id = (select auth.uid()))
  );
create policy "send messages" on public.messages
  for insert to authenticated with check (
    (sender = 'traveler' and traveler_id = (select auth.uid()))
    or (sender = 'guide' and exists (select 1 from public.guides g where g.id = guide_id and g.user_id = (select auth.uid())))
  );

alter publication supabase_realtime add table public.messages;

create view public.funnel with (security_invoker = true) as
select
  count(distinct session_id) filter (where event = 'view_guide')    as viewed_profile,
  count(distinct session_id) filter (where event = 'email_submit')  as submitted_email,
  count(distinct session_id) filter (where event = 'checkout_view') as viewed_checkout,
  count(distinct session_id) filter (where event = 'pay_click')     as clicked_pay,
  count(distinct session_id) filter (where event = 'guide_apply')   as guide_applied
from public.events;
revoke all on public.funnel from anon, authenticated;
