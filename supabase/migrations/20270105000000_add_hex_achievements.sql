-- Hex badges: when a round reached Magaling and Bathala, which pangrams were
-- found live, and the rules that use them.

-- Empty on rounds saved before these columns existed, where only the words and
-- the scores are known.
alter table public."saltong-hex-user-rounds"
  add column "magalingAt" timestamptz,
  add column "magalingLiveAt" timestamptz,
  add column "bathalaLiveAt" timestamptz,
  add column "livePangramTimes" timestamptz[];
comment on column public."saltong-hex-user-rounds"."magalingAt" is
  'When live and Vault points together first reached Magaling.';
comment on column public."saltong-hex-user-rounds"."magalingLiveAt" is
  'When live points alone first reached Magaling.';
comment on column public."saltong-hex-user-rounds"."bathalaLiveAt" is
  'When live points alone first reached Bathala.';
comment on column public."saltong-hex-user-rounds"."livePangramTimes" is
  'When each live pangram was found. A time is empty when it was found before times were saved.';

insert into public.achievement_rules (scope_key, achievement_key, metric, threshold)
select scope, rule.key, rule.metric, rule.threshold
from unnest(array['hex']) scope
cross join (values
  ('volume-1', 'volume', 1),
  ('volume-10', 'volume', 10),
  ('volume-50', 'volume', 50),
  ('volume-100', 'volume', 100),
  ('volume-250', 'volume', 250),
  ('volume-500', 'volume', 500),
  ('volume-1000', 'volume', 1000),
  ('streak-3', 'streak', 3),
  ('streak-7', 'streak', 7),
  ('streak-15', 'streak', 15),
  ('streak-30', 'streak', 30),
  ('streak-50', 'streak', 50),
  ('streak-100', 'streak', 100),
  ('pangrams-1', 'pangrams', 1),
  ('pangrams-10', 'pangrams', 10),
  ('pangrams-50', 'pangrams', 50),
  ('pangrams-100', 'pangrams', 100),
  ('pangrams-250', 'pangrams', 250),
  ('pangrams-500', 'pangrams', 500),
  ('pangrams-1000', 'pangrams', 1000),
  ('bathala-1', 'bathala', 1),
  ('bathala-streak-3', 'bathala_streak', 3),
  ('bathala-streak-7', 'bathala_streak', 7),
  ('bathala-streak-15', 'bathala_streak', 15),
  ('bathala-streak-30', 'bathala_streak', 30),
  ('bathala-streak-50', 'bathala_streak', 50),
  ('bathala-streak-100', 'bathala_streak', 100)
) rule(key, metric, threshold);

-- Scoring. These match src/features/hex/utils/index.ts.

-- A pangram uses every letter of the round.
create function private.is_hex_pangram(p_word text, p_root_word text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select coalesce(p_root_word, '') <> '' and translate(p_root_word, p_word, '') = '';
$$;

create function private.hex_word_score(p_word text, p_root_word text)
returns integer
language sql immutable
set search_path = ''
as $$
  select case when length(p_word) = 4 then 1 else length(p_word) end
    + case when private.is_hex_pangram(p_word, p_root_word) then 7 else 0 end;
$$;

-- The points needed for a rank: 0.15 for Magaling, 0.9 for Bathala.
create function private.hex_rank_score(p_share numeric, p_max_score bigint)
returns integer
language sql immutable
set search_path = ''
as $$
  select case when p_max_score > 0 then floor(p_share * p_max_score)::integer end;
$$;

-- What each of a player's Hex rounds proves. Only different words from the
-- round's list score, and saved live points count up to what those words allow.
-- A pangram counts as live when its time was saved as it was found, or when
-- every point in the round is live. Leave out the date to get every round.
create function private.hex_results(p_user uuid, p_date text default null)
returns table (
  puzzle_date date, round_number integer,
  magaling boolean, magaling_at timestamptz,
  magaling_live boolean, magaling_live_at timestamptz,
  bathala_live boolean, bathala_live_at timestamptz,
  live_pangram_times timestamptz[],
  bathala boolean
)
language sql stable
set search_path = ''
as $$
  with published as (
    select r.*, row_number() over (order by r.date)::integer as round_number,
      private.hex_rank_score(0.15, r."maxScore") as magaling_score,
      private.hex_rank_score(0.9, r."maxScore") as bathala_score
    from public."saltong-hex-rounds" r
  )
  select r.date::date, r.round_number,
    found.points >= r.magaling_score, u."magalingAt",
    live.points >= r.magaling_score, u."magalingLiveAt",
    live.points >= r.bathala_score, u."bathalaLiveAt",
    case
      when u."livePangramTimes" is not null then u."livePangramTimes"[1:found.pangrams]
      when live.points > 0 and live.points >= found.points
        then array_fill(null::timestamptz, array[found.pangrams])
      else '{}'
    end,
    found.points >= r.bathala_score
  from public."saltong-hex-user-rounds" u
  join published r on r.date = u.date
  cross join lateral (
    select coalesce(sum(private.hex_word_score(g.word, r."rootWord")), 0) as points,
      (count(*) filter (where private.is_hex_pangram(g.word, r."rootWord")))::integer as pangrams
    from (
      select unnest(string_to_array(lower(u."guessedWords"), ','))
      intersect
      select unnest(string_to_array(lower(r.words), ','))
    ) g(word)
  ) found
  cross join lateral (
    select least(coalesce(u."liveScore", 0), found.points - coalesce(u."vaultScore", 0)) as points
  ) live
  where u."userId" = p_user
    and (p_date is null or u.date = p_date);
$$;

create function private.hex_events(p_user uuid)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  with results as materialized (select * from private.hex_results(p_user))
  select m.metric, r.round_number, 1, null::text, r.puzzle_date, m.at
  from results r
  cross join lateral (values
    ('volume', r.magaling, r.magaling_at),
    ('streak', r.magaling_live, r.magaling_live_at),
    ('bathala', r.bathala_live, r.bathala_live_at),
    ('bathala_streak', r.bathala_live, r.bathala_live_at)
  ) m(metric, counts, at)
  where m.counts
  union all
  select 'pangrams', r.round_number, 1, null, r.puzzle_date, t.at
  from results r
  cross join lateral unnest(r.live_pangram_times) t(at);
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
  end if;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
