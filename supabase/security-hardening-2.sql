-- Security hardening pass 2.
-- Apply once in the Supabase SQL editor (dashboard → SQL editor → paste → run).

-- Fix 1: Add input validation + per-minute rate limit to aveniq_cv_get_share.
-- Without this, the read endpoint had no guards at all.
create or replace function public.aveniq_cv_get_share(p_id text)
returns table (title text, plan jsonb) language plpgsql volatile security definer set search_path = '' as $$
declare
  v_bucket text;
  v_n integer;
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9]{8,24}$' then
    raise exception 'bad id';
  end if;
  v_bucket := 'sr:' || pg_catalog.to_char(pg_catalog.now(), 'YYYYMMDDHH24MI');
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_bucket, 0)
  );
  insert into public.aveniq_cv_usage (day, kind, n)
    values (pg_catalog.current_date, v_bucket, 1)
    on conflict (day, kind) do update set n = public.aveniq_cv_usage.n + 1
    returning n into v_n;
  if v_n > 500 then
    raise exception 'busy';
  end if;
  return query
    select s.title, s.plan from public.aveniq_cv_shares s where s.id = p_id;
end;
$$;

revoke all on function public.aveniq_cv_get_share(text) from public;
grant execute on function public.aveniq_cv_get_share(text) to anon, authenticated;

-- Fix 2: morrow_feedback_submit used search_path = public (unhardened).
-- Changed to '' so all object references must be fully qualified.
create or replace function public.morrow_feedback_submit(p_kind text, p_message text, p_page text, p_email text, p_ua text)
returns void language plpgsql security definer set search_path = '' as $$
declare m text := btrim(coalesce(p_message,''));
begin
  if length(m) < 4 or length(m) > 2000 then raise exception 'message length'; end if;
  if (select count(*) from public.morrow_feedback where created_at > pg_catalog.now() - interval '1 minute') > 30 then raise exception 'busy'; end if;
  if exists (select 1 from public.morrow_feedback where message = m and created_at > pg_catalog.now() - interval '10 minutes') then return; end if;
  insert into public.morrow_feedback (user_id, email, kind, message, page, ua)
  values (
    auth.uid(),
    left(coalesce(p_email,''), 160),
    case when p_kind in ('bug','idea','other') then p_kind else 'other' end,
    m,
    left(coalesce(p_page,''), 300),
    left(coalesce(p_ua,''), 300)
  );
end;
$$;

revoke all on function public.morrow_feedback_submit(text,text,text,text,text) from public;
grant execute on function public.morrow_feedback_submit(text,text,text,text,text) to anon, authenticated;

-- Fix 3: aveniq_cv_room_put rate-limit check was racy (no advisory lock).
-- Two concurrent callers could both see count < 30 and both slip through.
create or replace function public.aveniq_cv_room_put(p_id text, p_key text, p_state text)
returns void language plpgsql security definer set search_path = '' as $$
declare is_new boolean;
begin
  if p_id !~ '^[A-Za-z0-9]{16,32}$' or length(coalesce(p_key,'')) < 16 then raise exception 'bad id'; end if;
  if length(coalesce(p_state,'')) > 600000 then raise exception 'too large'; end if;
  select not exists (select 1 from public.aveniq_cv_rooms where id = p_id) into is_new;
  if is_new then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('aveniq_cv_room_put_rate_limit', 0)
    );
    if (select count(*) from public.aveniq_cv_rooms where created_at > pg_catalog.now() - interval '1 minute') >= 30 then
      raise exception 'busy';
    end if;
  end if;
  insert into public.aveniq_cv_rooms (id, owner_key, state) values (p_id, p_key, p_state)
  on conflict (id) do update set state = excluded.state, updated_at = pg_catalog.now()
  where public.aveniq_cv_rooms.updated_at < pg_catalog.now() - interval '1 second';
end;
$$;

revoke all on function public.aveniq_cv_room_put(text,text,text) from public;
grant execute on function public.aveniq_cv_room_put(text,text,text) to anon, authenticated;
