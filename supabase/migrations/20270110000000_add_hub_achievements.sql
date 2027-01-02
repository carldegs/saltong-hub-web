-- Badges for playing across games: both daily sweeps and Hub Explorer. They use
-- the same results as each game's own badges.

insert into public.achievement_rules (scope_key, achievement_key, metric, threshold)
select scope, rule.key, rule.metric, rule.threshold
from unnest(array['hub']) scope
cross join (values
  ('saltong-sweep', 'saltong_sweep', 1),
  ('saltong-sweep-streak-3', 'saltong_sweep_streak', 3),
  ('saltong-sweep-streak-7', 'saltong_sweep_streak', 7),
  ('saltong-sweep-streak-30', 'saltong_sweep_streak', 30),
  ('saltong-sweep-streak-100', 'saltong_sweep_streak', 100),
  ('saltong-sweep-streak-250', 'saltong_sweep_streak', 250),
  ('saltong-sweep-streak-500', 'saltong_sweep_streak', 500),
  ('hub-sweeps-1', 'hub_sweeps', 1),
  ('hub-sweeps-5', 'hub_sweeps', 5),
  ('hub-sweeps-10', 'hub_sweeps', 10),
  ('hub-sweeps-25', 'hub_sweeps', 25),
  ('hub-sweeps-50', 'hub_sweeps', 50),
  ('hub-sweeps-75', 'hub_sweeps', 75),
  ('hub-sweeps-100', 'hub_sweeps', 100),
  ('hub-explorer', 'hub_explorer', 4)
) rule(key, metric, threshold);

-- Every result that counts toward a hub badge. `played_on` is the day it counts
-- for, and is empty for Vault results. Hex rounds last several days, so a live
-- Hex result counts on the day it reached Magaling.
create function private.hub_results(p_user uuid)
returns table (family text, mode text, played_on date, puzzle_date date, at timestamptz)
language sql stable
set search_path = ''
as $$
  select 'word', w.mode, case when w.solved_live then w.puzzle_date end, w.puzzle_date, w.won_at
  from private.word_wins(p_user) w
  union all
  select 'hex', null, case when h.magaling_live then (h.magaling_live_at at time zone 'Asia/Manila')::date end,
    h.puzzle_date, h.magaling_at
  from private.hex_results(p_user) h
  where h.magaling
  union all
  select 'sudoku', u.mode, case when u."solvedLive" then u.date end, u.date, u."completedAt"
  from public."sudoku-user-rounds" u
  where u."userId" = p_user and u."completedAt" is not null
  union all
  select 'mathinik', null, case when u."solvedLive" then u.date end, u.date, u."completedAt"
  from public."mathinik-user-rounds" u
  where u."userId" = p_user and u."completedAt" is not null;
$$;

create function private.hub_events(p_user uuid)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  with results as materialized (select * from private.hub_results(p_user)),
  -- A sweep is finished by the last game it needed.
  word_sweeps as (
    select r.played_on as day, case when bool_and(r.at is not null) then max(r.at) end as at
    from results r
    where r.family = 'word' and r.played_on is not null
    group by r.played_on
    having count(distinct r.mode) = 3
  ),
  hub_sweeps as (
    select f.day, case when bool_and(f.at is not null) then max(f.at) end as at
    from (
      select r.family, r.played_on as day, min(r.at) as at
      from results r where r.played_on is not null
      group by r.family, r.played_on
    ) f
    group by f.day
    having count(*) = 4
  ),
  -- The first result in each game family, from any day.
  families as (
    select distinct on (r.family) r.family, r.mode, r.puzzle_date, r.at
    from results r
    order by r.family, coalesce(r.at, (r.puzzle_date + 1)::timestamptz)
  )
  select m.metric, w.day - date '2000-01-01', 1, null::text, w.day, w.at
  from word_sweeps w
  cross join (values ('saltong_sweep'), ('saltong_sweep_streak')) m(metric)
  union all
  select 'hub_sweeps', h.day - date '2000-01-01', 1, null, h.day, h.at from hub_sweeps h
  union all
  select 'hub_explorer', null, 1, f.mode, f.puzzle_date, f.at from families f;
$$;

create or replace function private.achievement_events(p_user uuid, p_scope text)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language plpgsql stable
set search_path = ''
as $$
begin
  if p_scope in ('classic', 'mini', 'max') then
    return query select * from private.word_events(p_user, p_scope);
  elsif p_scope = 'hex' then
    return query select * from private.hex_events(p_user);
  elsif p_scope = 'sudoku' then
    return query select * from private.sudoku_events(p_user);
  elsif p_scope = 'mathinik' then
    return query select * from private.mathinik_events(p_user);
  elsif p_scope = 'hub' then
    return query select * from private.hub_events(p_user);
  end if;
end;
$$;

revoke all on function private.hub_results(uuid), private.hub_events(uuid) from public, anon, authenticated;
