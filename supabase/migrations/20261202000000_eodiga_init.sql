-- Eodiga schema. Applied to the shared Supabase project as migration `eodiga_init`.
-- Lives in its own `eodiga` schema so it doesn't collide with other apps' tables.
-- Dashboard settings this also needs (not settable via SQL):
--   * Settings → Data API → Exposed schemas: add `eodiga`
--   * Authentication → Sign In / Providers: enable "Allow anonymous sign-ins"
--   * Authentication → Emails → Magic Link template: include {{ .Token }} (6-digit code)

create schema if not exists eodiga;
grant usage on schema eodiga to anon, authenticated, service_role;

create table eodiga.guides (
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

create table eodiga.guide_applications (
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

create table eodiga.waitlist (
  email text primary key,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table eodiga.pass_reservations (
  id bigserial primary key,
  user_id uuid not null default auth.uid(),
  email text,
  plan text not null check (plan in ('day','three','week')),
  price_usd int not null,
  created_at timestamptz not null default now()
);

create table eodiga.messages (
  id bigserial primary key,
  traveler_id uuid not null default auth.uid(),
  guide_id uuid not null references eodiga.guides(id) on delete cascade,
  sender text not null check (sender in ('traveler','guide')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_thread_idx on eodiga.messages (traveler_id, guide_id, created_at);
create index messages_guide_idx on eodiga.messages (guide_id);
create index guides_user_idx on eodiga.guides (user_id);

create table eodiga.events (
  id bigserial primary key,
  user_id uuid default auth.uid(),
  session_id text,
  event text not null,
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index events_event_idx on eodiga.events (event);

-- privileges (RLS below restricts rows)
grant select on eodiga.guides to anon, authenticated;
grant select, insert on eodiga.guide_applications to authenticated;
grant insert on eodiga.waitlist to authenticated;
grant insert on eodiga.pass_reservations to authenticated;
grant select, insert on eodiga.messages to authenticated;
grant insert on eodiga.events to anon, authenticated;
grant usage on all sequences in schema eodiga to anon, authenticated;
grant all on all tables in schema eodiga to service_role;
grant all on all sequences in schema eodiga to service_role;

alter table eodiga.guides enable row level security;
alter table eodiga.guide_applications enable row level security;
alter table eodiga.waitlist enable row level security;
alter table eodiga.pass_reservations enable row level security;
alter table eodiga.messages enable row level security;
alter table eodiga.events enable row level security;

create policy "guides are public" on eodiga.guides for select to anon, authenticated using (active);

create policy "insert own application" on eodiga.guide_applications
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "read own application" on eodiga.guide_applications
  for select to authenticated using (user_id = (select auth.uid()));

create policy "join waitlist" on eodiga.waitlist
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "reserve pass" on eodiga.pass_reservations
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "log events" on eodiga.events
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));

create policy "read messages" on eodiga.messages
  for select to authenticated using (
    traveler_id = (select auth.uid())
    or exists (select 1 from eodiga.guides g where g.id = guide_id and g.user_id = (select auth.uid()))
  );
create policy "send messages" on eodiga.messages
  for insert to authenticated with check (
    (sender = 'traveler' and traveler_id = (select auth.uid()))
    or (sender = 'guide' and exists (select 1 from eodiga.guides g where g.id = guide_id and g.user_id = (select auth.uid())))
  );

alter publication supabase_realtime add table eodiga.messages;

create view eodiga.funnel with (security_invoker = true) as
select
  count(distinct session_id) filter (where event = 'view_guide')    as viewed_profile,
  count(distinct session_id) filter (where event = 'email_submit')  as submitted_email,
  count(distinct session_id) filter (where event = 'checkout_view') as viewed_checkout,
  count(distinct session_id) filter (where event = 'pay_click')     as clicked_pay,
  count(distinct session_id) filter (where event = 'guide_apply')   as guide_applied
from eodiga.events;
revoke all on eodiga.funnel from anon, authenticated;
