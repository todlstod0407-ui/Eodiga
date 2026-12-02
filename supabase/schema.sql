-- Local Buddy MVP schema. Run in the Supabase SQL editor.
-- Requires: Authentication → Providers → "Anonymous sign-ins" enabled,
--           and Email OTP enabled (for guide school-email verification).

-- Guides shown in the Explore tab (curated by us after reviewing applications)
create table if not exists public.guides (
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
  user_id uuid references auth.users(id), -- the guide's own login, once approved
  created_at timestamptz not null default now()
);

-- Guide applications (school email verified via OTP before insert)
create table if not exists public.guide_applications (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users(id),
  name text not null,
  school_email text not null,
  university text not null,
  major text,
  languages text[] not null default '{}',
  area text,
  bio text,
  status text not null default 'pending', -- pending | approved | rejected
  created_at timestamptz not null default now()
);

-- XYZ hypothesis 1: emails submitted to unlock profiles
create table if not exists public.waitlist (
  email text primary key,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- XYZ hypothesis 3: fake-door "Reserve pass" clicks (no charge)
create table if not exists public.pass_reservations (
  id bigserial primary key,
  user_id uuid not null default auth.uid(),
  email text,
  plan text not null,
  price_usd int not null,
  created_at timestamptz not null default now()
);

-- Chat (one thread per traveler × guide)
create table if not exists public.messages (
  id bigserial primary key,
  traveler_id uuid not null default auth.uid(),
  guide_id uuid not null references public.guides(id) on delete cascade,
  sender text not null check (sender in ('traveler', 'guide')),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (traveler_id, guide_id, created_at);

-- Funnel analytics
create table if not exists public.events (
  id bigserial primary key,
  user_id uuid default auth.uid(),
  session_id text,
  event text not null,
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
alter table public.guides enable row level security;
alter table public.guide_applications enable row level security;
alter table public.waitlist enable row level security;
alter table public.pass_reservations enable row level security;
alter table public.messages enable row level security;
alter table public.events enable row level security;

create policy "guides are public" on public.guides
  for select using (active);

create policy "insert own application" on public.guide_applications
  for insert to authenticated with check (user_id = auth.uid());
create policy "read own application" on public.guide_applications
  for select to authenticated using (user_id = auth.uid());

create policy "join waitlist" on public.waitlist
  for insert to authenticated with check (user_id = auth.uid());
create policy "update own waitlist row" on public.waitlist
  for update to authenticated using (user_id = auth.uid());

create policy "reserve pass" on public.pass_reservations
  for insert to authenticated with check (user_id = auth.uid());

create policy "log events" on public.events
  for insert to authenticated with check (user_id = auth.uid());

-- travelers send/read their own threads
create policy "traveler sends" on public.messages
  for insert to authenticated
  with check (traveler_id = auth.uid() and sender = 'traveler');
create policy "traveler reads" on public.messages
  for select to authenticated using (traveler_id = auth.uid());

-- guides (approved, linked via guides.user_id) read/reply in their threads
create policy "guide reads" on public.messages
  for select to authenticated
  using (exists (select 1 from public.guides g where g.id = guide_id and g.user_id = auth.uid()));
create policy "guide replies" on public.messages
  for insert to authenticated
  with check (
    sender = 'guide'
    and exists (select 1 from public.guides g where g.id = guide_id and g.user_id = auth.uid())
  );

-- realtime for chat
alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------- funnel view
-- Conversion per XYZ step, by unique session
create or replace view public.funnel as
select
  count(distinct session_id) filter (where event = 'view_guide')    as viewed_profile,
  count(distinct session_id) filter (where event = 'email_submit')  as submitted_email,
  count(distinct session_id) filter (where event = 'checkout_view') as viewed_checkout,
  count(distinct session_id) filter (where event = 'pay_click')     as clicked_pay,
  count(distinct session_id) filter (where event = 'guide_apply')   as guide_applied
from public.events;
revoke all on public.funnel from anon, authenticated;
