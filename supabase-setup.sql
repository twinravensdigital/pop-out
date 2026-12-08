-- Pop-Out shared leaderboard. Paste this whole file into Supabase > SQL Editor > New query > Run. Safe to run more than once.
-- The table is locked: the game can only call the two functions below, never read or edit rows directly.

create table if not exists public.scores (
  player_id  uuid primary key,
  name       text not null check (char_length(name) between 3 and 14),
  best       int  not null default 0,
  week       text not null default '',
  week_best  int  not null default 0,
  streak     int  not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.scores enable row level security;   -- no policies on purpose: direct table access is blocked

-- Called by the game after a run ends. Validates the name, caps impossible scores, keeps the best, resets the weekly board each ISO week (Monday, UTC).
create or replace function public.submit_score(p_id uuid, p_name text, p_score int, p_rounds int, p_streak int)
returns table(all_rank bigint, week_rank bigint)
language plpgsql security definer set search_path = public as $$
declare
  wk text := to_char((now() at time zone 'utc'), 'IYYY-"W"IW');
  sc int;
  st int;
begin
  if p_id is null then raise exception 'bad id'; end if;
  if p_name is null or p_name !~ '^[A-Za-z0-9 _-]{3,14}$' then raise exception 'bad name'; end if;
  if lower(p_name) ~ '(fuck|shit|bitch|cunt|nigg|fag|rape|nazi|whore|slut|dick|cock|pussy|admin|moderator)' then raise exception 'name not allowed'; end if;
  -- the most a single round can ever score is 35 points, so no run can beat 35 x rounds (and runs over 300 rounds are capped)
  sc := greatest(0, least(coalesce(p_score, 0), 35 * least(greatest(coalesce(p_rounds, 0), 0), 300)));
  st := greatest(0, least(coalesce(p_streak, 0), 3650));

  insert into public.scores as s (player_id, name, best, week, week_best, streak, updated_at)
  values (p_id, trim(p_name), sc, wk, sc, st, now())
  on conflict (player_id) do update set
    name       = excluded.name,
    best       = greatest(s.best, excluded.best),
    week_best  = case when s.week = wk then greatest(s.week_best, excluded.week_best) else excluded.week_best end,
    week       = wk,
    streak     = excluded.streak,
    updated_at = now();

  return query
    select (select count(*) + 1 from public.scores x where x.best > me.best),
           (select count(*) + 1 from public.scores x where x.week = wk and x.week_best > me.week_best)
    from public.scores me where me.player_id = p_id;
end $$;

-- Top 50 for a board ('all', 'week' or 'streak'), plus the caller's own row if they are outside the top 50.
create or replace function public.get_leaderboard(p_kind text, p_id uuid default null)
returns table(rank bigint, name text, score int, me boolean)
language sql security definer stable set search_path = public as $$
  with s as (
    select player_id, name,
      case p_kind
        when 'week'   then case when week = to_char((now() at time zone 'utc'), 'IYYY-"W"IW') then week_best else 0 end
        when 'streak' then case when updated_at > now() - interval '48 hours' then streak else 0 end
        else best end as score
    from public.scores
  ), r as (
    select player_id, name, score, rank() over (order by score desc) as rnk from s where score > 0
  )
  select rnk, name, score, (player_id = p_id) from r
  where rnk <= 50 or player_id = p_id
  order by rnk, name
  limit 51;
$$;

revoke all on function public.submit_score(uuid, text, int, int, int) from public;
revoke all on function public.get_leaderboard(text, uuid) from public;
grant execute on function public.submit_score(uuid, text, int, int, int) to anon, authenticated;
grant execute on function public.get_leaderboard(text, uuid) to anon, authenticated;

-- Housekeeping (run by hand when needed): remove a player, or see everyone
--   delete from public.scores where name = 'SomeName';
--   select name, best, week_best, streak, updated_at from public.scores order by best desc;
