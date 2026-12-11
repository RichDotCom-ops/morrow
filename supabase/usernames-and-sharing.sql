-- Usernames, people search, and sending a recording to a specific person.
-- Applied to the live "morrow" project on 2026-12-11. Additive only.
create table if not exists public.morrow_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  constraint morrow_username_format check (username ~ '^[a-z0-9_]{3,20}$')
);
create unique index if not exists morrow_profiles_username_key on public.morrow_profiles (username);
alter table public.morrow_profiles enable row level security;
revoke all on public.morrow_profiles from anon, authenticated;
grant select on public.morrow_profiles to authenticated;
create policy prof_select_own on public.morrow_profiles for select to authenticated using (user_id = (select auth.uid()));

-- claim or change my username. returns ok | taken | invalid | auth
create or replace function public.morrow_set_username(p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  u text := lower(btrim(coalesce(p_username,'')));
  me uuid := auth.uid();
begin
  if me is null then return 'auth'; end if;
  if u !~ '^[a-z0-9_]{3,20}$' then return 'invalid'; end if;
  if exists (select 1 from public.morrow_profiles where username = u and user_id <> me) then return 'taken'; end if;
  insert into public.morrow_profiles (user_id, username) values (me, u)
  on conflict (user_id) do update set username = excluded.username;
  return 'ok';
exception when unique_violation then return 'taken';
end $$;

-- search people by username prefix (signed-in only, 2+ characters, 8 results, never returns email or ids)
create or replace function public.morrow_find_users(p_q text) returns table(username text, name text)
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := lower(btrim(coalesce(p_q,'')));
  me uuid := auth.uid();
begin
  q := regexp_replace(q, '^@', '');
  if me is null or q !~ '^[a-z0-9_]{2,20}$' then return; end if;
  return query
    select p.username, left(coalesce(u.raw_user_meta_data->>'name',''), 40)
    from public.morrow_profiles p join auth.users u on u.id = p.user_id
    where p.user_id <> me and p.username like q || '%'
    order by (p.username = q) desc, p.username limit 8;
end $$;

-- send a recording I made to one person by username. returns ok | private | nouser | notmine | full | auth
create or replace function public.morrow_rec_share(p_rec uuid, p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r record;
  t uuid;
  u text := regexp_replace(lower(btrim(coalesce(p_username,''))), '^@', '');
begin
  if me is null then return 'auth'; end if;
  select id, room, private into r from public.morrow_recordings where id = p_rec and created_by = me;
  if not found then return 'notmine'; end if;
  if r.private then return 'private'; end if;
  select user_id into t from public.morrow_profiles where username = u;
  if t is null then return 'nouser'; end if;
  if (select count(*) from public.morrow_recording_access a where a.rec_id = p_rec) >= 50 then return 'full'; end if;
  insert into public.morrow_recording_access (rec_id, room, user_id) values (p_rec, r.room, t) on conflict do nothing;
  return 'ok';
end $$;

revoke all on function public.morrow_set_username(text), public.morrow_find_users(text), public.morrow_rec_share(uuid,text) from public, anon;
grant execute on function public.morrow_set_username(text), public.morrow_find_users(text), public.morrow_rec_share(uuid,text) to authenticated;
