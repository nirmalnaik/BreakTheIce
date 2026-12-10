-- Run once after Phase 1. Additive: existing profiles, RSVPs and chats are preserved.
begin;
alter table public.profiles add column if not exists github_data jsonb;
grant update (github_data) on public.profiles to authenticated;

create table public.event_intents (
  event_id uuid not null,
  profile_id uuid not null,
  looking_for text not null check (char_length(trim(looking_for)) between 1 and 1200),
  working_on text not null check (char_length(trim(working_on)) between 1 and 1200),
  people_to_meet text not null check (char_length(trim(people_to_meet)) between 1 and 1200),
  topics text not null check (char_length(trim(topics)) between 1 and 1200),
  success_looks_like text not null check (char_length(trim(success_looks_like)) between 1 and 1200),
  ai_consent boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (event_id, profile_id),
  foreign key (event_id, profile_id) references public.event_attendees(event_id, profile_id) on delete cascade
);
alter table public.event_intents enable row level security;
revoke all on public.event_intents from anon, authenticated;
grant select, insert, update on public.event_intents to authenticated;
grant all on public.event_intents to service_role;
create policy "Read own intent or consenting shared attendees" on public.event_intents for select to authenticated using (
  profile_id = (select auth.uid()) or (ai_consent and exists (
    select 1 from public.event_attendees a where a.event_id = event_intents.event_id and a.profile_id = (select auth.uid())
  ))
);
create policy "Save only your event intent" on public.event_intents for insert to authenticated
  with check (profile_id = (select auth.uid()));
create policy "Edit only your event intent" on public.event_intents for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

create table public.connection_notes (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  connection_id uuid not null references public.connections(id) on delete cascade,
  notes text not null default '' check (char_length(notes) <= 4000),
  met_in_person boolean not null default false,
  meaningful_conversation boolean not null default false,
  follow_up text not null default '' check (char_length(follow_up) <= 2000),
  updated_at timestamptz not null default now(),
  primary key(owner_id, connection_id),
  check (not meaningful_conversation or met_in_person)
);
alter table public.connection_notes enable row level security;
revoke all on public.connection_notes from anon, authenticated;
grant select, insert, update, delete on public.connection_notes to authenticated;
grant all on public.connection_notes to service_role;
create policy "Private companion notes belong only to you" on public.connection_notes for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and exists (
    select 1 from public.connections c where c.id = connection_id and (select auth.uid()) in (c.requester_id, c.recipient_id)
  ));

create table public.event_matches (
  event_id uuid not null,
  profile_id uuid not null,
  matches jsonb not null default '[]'::jsonb check (jsonb_typeof(matches) = 'array'),
  created_at timestamptz not null default now(),
  primary key(event_id, profile_id),
  foreign key(event_id, profile_id) references public.event_attendees(event_id, profile_id) on delete cascade
);
alter table public.event_matches enable row level security;
revoke all on public.event_matches from anon, authenticated;
grant select, insert, update on public.event_matches to authenticated;
grant all on public.event_matches to service_role;
create policy "Only you can read and save your recommendations" on public.event_matches for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- Atomic, per-user/per-event cooldown prevents duplicate expensive generations.
create table public.match_generation_limits (
  event_id uuid not null,
  profile_id uuid not null,
  requested_at timestamptz not null default now(),
  primary key(event_id, profile_id),
  foreign key(event_id, profile_id) references public.event_attendees(event_id, profile_id) on delete cascade
);
alter table public.match_generation_limits enable row level security;
revoke all on public.match_generation_limits from anon, authenticated;
grant all on public.match_generation_limits to service_role;
create function public.claim_match_generation(p_event_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare claimed boolean;
begin
  if auth.uid() is null or not exists (
    select 1 from public.event_intents i where i.event_id = p_event_id and i.profile_id = auth.uid() and i.ai_consent
  ) then return false; end if;
  insert into public.match_generation_limits(event_id, profile_id) values(p_event_id, auth.uid())
  on conflict (event_id, profile_id) do update set requested_at = now()
  where public.match_generation_limits.requested_at < now() - interval '30 seconds'
  returning true into claimed;
  return coalesce(claimed, false);
end;
$$;
revoke all on function public.claim_match_generation(uuid) from public, anon;
grant execute on function public.claim_match_generation(uuid) to authenticated;

-- Preserve existing publication entries; enable only our two necessary tables.
do $$
begin
  if not exists(select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'connections') then
    alter publication supabase_realtime add table public.connections;
  end if;
end;
$$;
commit;
