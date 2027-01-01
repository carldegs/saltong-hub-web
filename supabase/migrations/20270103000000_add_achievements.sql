-- Achievements: which badges exist, who has earned them, and how saved rounds
-- turn into badges.
--
-- Every badge is a number to reach. private.achievement_events lists the results
-- that count toward each number, and private.evaluate_achievements awards a
-- badge once its number is reached. Older rounds count too, from the next save that earns something.

-- Functions in this schema can't be called through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.achievement_rules (
  scope_key text not null,
  achievement_key text not null,
  metric text not null,
  threshold integer not null check (threshold > 0),
  primary key (scope_key, achievement_key),
  unique (scope_key, metric, threshold)
);
comment on table public.achievement_rules is
  'Must match src/features/achievements/catalog.ts. Metrics ending in "streak" count rounds in a row. Others add up.';

create table public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  scope_key text not null,
  achievement_key text not null,
  recorded_at timestamptz not null default now(),
  earned_at timestamptz,
  mode text,
  puzzle_date date,
  save_ref uuid,
  primary key (user_id, scope_key, achievement_key),
  foreign key (scope_key, achievement_key)
    references public.achievement_rules (scope_key, achievement_key)
);
comment on column public.user_achievements.earned_at is
  'Empty when older rounds prove the badge but not the exact time.';
comment on column public.user_achievements.save_ref is
  'The save that earned the badge, so a retry can return it again.';

alter table public.achievement_rules enable row level security;
alter table public.user_achievements enable row level security;
revoke all on public.achievement_rules, public.user_achievements from anon, authenticated;
grant select on public.user_achievements to authenticated;
create policy "Users can view their own achievements"
  on public.user_achievements
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Word games ------------------------------------------------------------------

insert into public.achievement_rules (scope_key, achievement_key, metric, threshold)
select mode, rule.key, rule.metric, rule.threshold
from unnest(array['classic', 'mini', 'max']) mode
cross join (values
  ('volume-1', 'volume', 1),
  ('volume-10', 'volume', 10),
  ('volume-50', 'volume', 50),
  ('volume-100', 'volume', 100),
  ('volume-250', 'volume', 250),
  ('volume-500', 'volume', 500),
  ('volume-1000', 'volume', 1000),
  ('streak-7', 'streak', 7),
  ('streak-30', 'streak', 30),
  ('streak-100', 'streak', 100),
  ('streak-250', 'streak', 250),
  ('streak-500', 'streak', 500),
  ('streak-1000', 'streak', 1000),
  ('first-guess-1', 'first_guess', 1),
  ('first-guess-10', 'first_guess', 10),
  ('first-guess-100', 'first_guess', 100),
  ('last-guess', 'last_guess', 1),
  ('three-or-fewer', 'three_or_fewer', 10)
) rule(key, metric, threshold);

-- A win counts only when the saved guesses prove it: whole guesses, within the
-- limit, ending on the answer, with the answer not guessed earlier.
create function private.word_wins(p_user uuid)
returns table (
  mode text, puzzle_date date, turn integer, max_turns integer,
  solved_live boolean, won_at timestamptz
)
language sql stable
set search_path = ''
as $$
  select u.mode, u.date::date, g.turn, g.max_turns,
    coalesce(u."solvedLive", false), u."endedAt"
  from public."saltong-user-rounds" u
  join public."saltong-rounds" r on r.mode = u.mode and r.date = u.date
  cross join lateral (
    select lower(u.grid) as grid, lower(r.word) as word,
      length(u.grid) / length(r.word) as turn,
      case u.mode when 'classic' then 6 when 'mini' then 5 when 'max' then 8 end as max_turns
  ) g
  where u."userId" = p_user
    and u."isCorrect"
    and length(g.grid) % length(g.word) = 0
    and g.turn between 1 and g.max_turns
    and right(g.grid, length(g.word)) = g.word
    and not exists (
      select 1 from generate_series(0, g.turn - 2) n
      where substr(g.grid, n * length(g.word) + 1, length(g.word)) = g.word
    );
$$;

-- The results in one word game that count toward its badges. Every game has a
-- function like this, with the columns described on achievement_events.
create function private.word_events(p_user uuid, p_mode text)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  select m.metric, w.puzzle_date - date '2000-01-01', 1, w.mode, w.puzzle_date, w.won_at
  from private.word_wins(p_user) w
  cross join lateral (values
    ('volume', true),
    ('streak', w.solved_live),
    ('first_guess', w.solved_live and w.turn = 1),
    ('last_guess', w.solved_live and w.turn = w.max_turns),
    ('three_or_fewer', w.solved_live and w.turn <= 3)
  ) m(metric, counts)
  where w.mode = p_mode and m.counts;
$$;

-- Evaluating ------------------------------------------------------------------

-- One row per result that counts toward a metric. `seq` puts streaks in order:
-- two results are in a row when their numbers are one apart. `amount` is how
-- much the result adds. `at` is empty when the exact time isn't known.
create function private.achievement_events(p_user uuid, p_scope text)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language plpgsql stable
set search_path = ''
as $$
begin
  if p_scope in ('classic', 'mini', 'max') then
    return query select * from private.word_events(p_user, p_scope);
  end if;
end;
$$;

-- Every badge the player qualifies for in one scope, with the result that
-- completed it. The date is empty when that result's time isn't known.
create function private.qualified_achievements(p_user uuid, p_scope text)
returns table (
  achievement_key text, earned_at timestamptz, mode text, puzzle_date date
)
language sql stable
set search_path = ''
as $$
  with events as (
    select * from private.achievement_events(p_user, p_scope)
  ),
  totals as (
    select e.metric, e.mode, e.puzzle_date, e.at,
      sum(e.amount) over sofar as reached,
      row_number() over sofar as position
    from events e
    where e.metric !~ 'streak$'
    window sofar as (
      partition by e.metric
      order by coalesce(e.at, (e.puzzle_date + 1)::timestamptz), e.puzzle_date, e.mode
      rows unbounded preceding
    )
  ),
  days as (
    select distinct on (e.metric, e.seq) e.metric, e.seq, e.mode, e.puzzle_date, e.at
    from events e
    where e.metric ~ 'streak$'
    order by e.metric, e.seq, e.at nulls last, e.mode
  ),
  runs as (
    select d.*, d.seq - row_number() over (partition by d.metric order by d.seq) as run
    from days d
  ),
  streaks as (
    select r.metric, r.mode, r.puzzle_date, r.at,
      count(*) over sofar as reached,
      r.seq as position
    from runs r
    window sofar as (partition by r.metric, r.run order by r.seq rows unbounded preceding)
  ),
  reached as (
    select * from totals union all select * from streaks
  )
  select distinct on (rule.achievement_key)
    rule.achievement_key,
    r.at,
    r.mode,
    r.puzzle_date
  from public.achievement_rules rule
  join reached r on r.metric = rule.metric and r.reached >= rule.threshold
  where rule.scope_key = p_scope
  order by rule.achievement_key, r.position;
$$;

-- Saves for one player run one at a time, so results saved together in two
-- games can't miss a badge that needs both. Call this before writing a round.
create function private.lock_player(p_user uuid)
returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('achievements:' || p_user::text, 0));
$$;

-- Awards what the player newly qualifies for, and returns the badges this save
-- earned. Calling it again with the same save returns the same badges.
create function private.evaluate_achievements(
  p_user uuid, p_scopes text[], p_save_ref uuid default null
)
returns setof public.user_achievements
language plpgsql
set search_path = ''
as $$
begin
  perform private.lock_player(p_user);

  -- A problem here must not stop the round from saving. The next save that earns
  -- something checks everything again.
  begin
    insert into public.user_achievements
      (user_id, scope_key, achievement_key, earned_at, mode, puzzle_date, save_ref)
    select p_user, s.scope, q.achievement_key, q.earned_at, q.mode, q.puzzle_date, p_save_ref
    from unnest(p_scopes) s(scope)
    cross join lateral private.qualified_achievements(p_user, s.scope) q
    where not exists (
      select 1 from public.user_achievements a
      where a.user_id = p_user
        and a.scope_key = s.scope
        and a.achievement_key = q.achievement_key
    );
  exception when others then
    raise warning 'Could not award badges: %', sqlerrm;
  end;

  return query
    select a.* from public.user_achievements a
    where a.user_id = p_user and p_save_ref is not null and a.save_ref = p_save_ref;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
