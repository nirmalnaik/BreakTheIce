-- Apply once in Supabase SQL Editor, or with `supabase db push`.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  headline text not null default '' check (char_length(headline) <= 160),
  bio text not null default '' check (char_length(bio) <= 1000),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  networking_goals text[] not null default '{}' check (cardinality(networking_goals) <= 6),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  constraint complete_profile check (not onboarded or (
    char_length(trim(name)) > 0 and char_length(trim(headline)) > 0
    and cardinality(interests) > 0 and cardinality(networking_goals) > 0
  ))
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  location text not null check (char_length(trim(location)) between 1 and 240),
  starts_at timestamptz not null,
  category text not null default 'Community',
  cover_style text not null default 'coral' check (cover_style in ('coral', 'sage', 'lilac')),
  duration_minutes integer not null default 120 check (duration_minutes between 15 and 1440),
  created_at timestamptz not null default now()
);

create table public.event_attendees (
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, profile_id)
);
create index event_attendees_profile_idx on public.event_attendees(profile_id);
create index events_starts_at_idx on public.events(starts_at);

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  constraint no_self_connection check (requester_id <> recipient_id)
);
-- One relationship per pair, including requests made in the opposite direction.
create unique index connections_pair_idx on public.connections (
  least(requester_id, recipient_id), greatest(requester_id, recipient_id)
);
create index connections_requester_idx on public.connections(requester_id);
create index connections_recipient_idx on public.connections(recipient_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  -- A connection is the two-person conversation. No extra conversation service.
  conversation_id uuid not null references public.connections(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index messages_conversation_time_idx on public.messages(conversation_id, created_at);
create index messages_sender_idx on public.messages(sender_id);

create function public.create_profile_for_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke all on function public.create_profile_for_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.create_profile_for_user();
-- Also support accounts created before this migration.
insert into public.profiles (id) select id from auth.users on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;

-- Explicit column grants prevent changing ownership, server timestamps, or
-- accepting a connection at creation time. RLS and privileges work together.
revoke all on public.profiles, public.events, public.event_attendees, public.connections, public.messages from anon, authenticated;
grant select on public.events to anon, authenticated;
grant select on public.profiles, public.event_attendees, public.connections, public.messages to authenticated;
grant insert (id, name, headline, bio, interests, networking_goals, onboarded) on public.profiles to authenticated;
grant update (name, headline, bio, interests, networking_goals, onboarded) on public.profiles to authenticated;
grant insert (event_id, profile_id) on public.event_attendees to authenticated;
grant delete on public.event_attendees to authenticated;
grant insert (requester_id, recipient_id) on public.connections to authenticated;
grant update (status) on public.connections to authenticated;
grant insert (conversation_id, sender_id, content) on public.messages to authenticated;
grant all on public.profiles, public.events, public.event_attendees, public.connections, public.messages to service_role;

create policy "Members see completed profiles and their own draft" on public.profiles
  for select to authenticated using (onboarded or id = (select auth.uid()));
create policy "Create your own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "Edit your own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Anyone can discover events" on public.events for select to anon, authenticated using (true);
-- Event attendance and completed professional profiles are visible to signed-in
-- members; account email addresses remain in auth.users, never in public profiles.
create policy "Members can see attendance" on public.event_attendees for select to authenticated using (true);
create policy "RSVP as yourself to an upcoming event" on public.event_attendees
  for insert to authenticated with check (
    profile_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.onboarded)
    and exists (select 1 from public.events e where e.id = event_id and e.starts_at > now())
  );
create policy "Leave your own events" on public.event_attendees
  for delete to authenticated using (profile_id = (select auth.uid()));

create policy "Only participants see connection requests" on public.connections
  for select to authenticated using ((select auth.uid()) in (requester_id, recipient_id));
create policy "Request a connection with a shared attendee" on public.connections
  for insert to authenticated with check (
    requester_id = (select auth.uid()) and status = 'pending'
    and exists (
      select 1 from public.event_attendees mine
      join public.event_attendees theirs on mine.event_id = theirs.event_id
      where mine.profile_id = (select auth.uid()) and theirs.profile_id = recipient_id
    )
    and exists (select 1 from public.profiles p where p.id = requester_id and p.onboarded)
    and exists (select 1 from public.profiles p where p.id = recipient_id and p.onboarded)
  );
create policy "Only the recipient can answer a pending request" on public.connections
  for update to authenticated
  using (recipient_id = (select auth.uid()) and status = 'pending')
  with check (recipient_id = (select auth.uid()) and status in ('accepted', 'declined'));

create policy "Only accepted conversation participants can read messages" on public.messages
  for select to authenticated using (
    exists (select 1 from public.connections c where c.id = conversation_id
      and c.status = 'accepted' and (select auth.uid()) in (c.requester_id, c.recipient_id))
  );
create policy "Only accepted participants can send as themselves" on public.messages
  for insert to authenticated with check (
    sender_id = (select auth.uid())
    and exists (select 1 from public.connections c where c.id = conversation_id
      and c.status = 'accepted' and (select auth.uid()) in (c.requester_id, c.recipient_id))
  );
-- No message UPDATE/DELETE policies or grants: messages cannot be reassigned,
-- edited or deleted through the public API in Phase 1.
commit;
