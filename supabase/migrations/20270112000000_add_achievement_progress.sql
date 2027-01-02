-- What the profile and Achievements pages show: earned badges, progress toward
-- the rest, and today's sweeps. It never returns rounds, guesses or answers.

-- How far a player is on each number that badges count. A streak's `value` is
-- the one still going, so it's 0 once a day (or a Hex round) was missed. Today
-- doesn't count as missed until it's over. `best` is the longest ever.
create function private.achievement_progress(p_user uuid)
returns table (scope_key text, metric text, value integer, best integer)
language sql stable
set search_path = ''
as $$
  with scopes as (
    select distinct r.scope_key,
      case r.scope_key
        when 'hex' then (
          select count(*)::integer from public."saltong-hex-rounds" h
          where h.date <= private.hex_live_date(now())::text
        )
        else (now() at time zone 'Asia/Manila')::date - date '2000-01-01'
      end as latest
    from public.achievement_rules r
  ),
  events as materialized (
    select s.scope_key, s.latest, e.metric, e.seq, e.amount
    from scopes s
    cross join lateral private.achievement_events(p_user, s.scope_key) e
  ),
  days as (
    select distinct e.scope_key, e.latest, e.metric, e.seq
    from events e where e.metric ~ 'streak$'
  ),
  runs as (
    select r.scope_key, r.metric, count(*)::integer as length,
      max(r.seq) >= r.latest - 1 as going
    from (
      select d.*, d.seq - row_number() over (
        partition by d.scope_key, d.metric order by d.seq
      ) as run
      from days d
    ) r
    group by r.scope_key, r.metric, r.latest, r.run
  )
  select e.scope_key, e.metric, sum(e.amount)::integer, sum(e.amount)::integer
  from events e
  where e.metric !~ 'streak$'
  group by e.scope_key, e.metric
  union all
  select r.scope_key, r.metric,
    coalesce(max(r.length) filter (where r.going), 0), max(r.length)
  from runs r
  group by r.scope_key, r.metric;
$$;

-- The server calls this after checking who is asking.
create function public.get_achievements(p_user uuid)
returns jsonb
language sql stable
set search_path = ''
as $$
  with today as (
    select (now() at time zone 'Asia/Manila')::date as day
  ),
  results as materialized (select * from private.hub_results(p_user))
  select jsonb_build_object(
    'earned', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'scope', a.scope_key,
        'key', a.achievement_key,
        'earnedAt', a.earned_at,
        'recordedAt', a.recorded_at
      )), '[]')
      from public.user_achievements a where a.user_id = p_user
    ),
    'progress', (
      select coalesce(jsonb_agg(to_jsonb(p) - 'scope_key' || jsonb_build_object('scope', p.scope_key)), '[]')
      from private.achievement_progress(p_user) p
    ),
    'today', jsonb_build_object(
      'won', (
        select coalesce(jsonb_agg(distinct coalesce(r.mode, r.family)), '[]')
        from results r
        where r.family in ('word', 'hex') and r.played_on = today.day
      ) || (
        select coalesce(jsonb_agg(distinct r.family), '[]')
        from results r
        where r.family in ('sudoku', 'mathinik') and r.played_on = today.day
      ),
      'lost', (
        select coalesce(jsonb_agg(distinct u.mode), '[]')
        from public."saltong-user-rounds" u
        where u."userId" = p_user and u.date = today.day::text
          and u."endedAt" is not null and not u."isCorrect"
      ),
      -- This Hex round was finished on an earlier day, so it can't count today.
      'hexDoneEarlier', exists (
        select 1 from results r
        where r.family = 'hex' and r.played_on < today.day
          and r.puzzle_date = private.hex_live_date(now())
      )
    )
  )
  from today;
$$;

revoke all on function private.achievement_progress(uuid) from public, anon, authenticated;
revoke all on function public.get_achievements(uuid) from public, anon, authenticated;
grant execute on function public.get_achievements(uuid) to service_role;
