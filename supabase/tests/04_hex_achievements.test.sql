begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- Scoring. src/features/hex/utils/index.test.ts checks the same values.
select is(private.hex_word_score(w, 'dalawin'), score, w || ' is worth ' || score)
from (values ('wala', 1), ('dalaw', 5), ('dalawa', 6), ('dalawin', 14), ('dinadalaw', 16)) v(w, score);
select is(array[private.hex_rank_score(0.15, m), private.hex_rank_score(0.9, m)], cutoffs, 'rank cutoffs for a maximum of ' || m)
from (values (100, array[15, 90]), (99, array[14, 89]), (106, array[15, 95]), (107, array[16, 96]), (284, array[42, 255]), (7, array[1, 6])) v(m, cutoffs);
select is(private.hex_rank_score(0.9, null), null, 'no cutoff without a maximum score');

insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000031', 'hex@example.test');

-- 20 rounds before the sample data, three days apart. Each word list is worth
-- 100: two pangrams at 14 each, and 72 for the long word.
insert into public."saltong-hex-rounds" (date, "rootWord", "centerLetter", "roundId", "maxScore", words)
select (date '1999-01-01' + n * 3)::text, 'dalawin', 'a', 900000 + n, 100,
  'dalawin,daliwan,wala,' || repeat('a', 72)
from generate_series(1, 20) n;

create function pg_temp.play(p_round int, p_words text, p_live numeric, p_vault numeric default null)
returns void language sql as $$
  insert into public."saltong-hex-user-rounds" ("userId", date, "guessedWords", "liveScore", "vaultScore", "updatedAt")
  values ('a0000000-0000-4000-8000-000000000031', (date '1999-01-01' + p_round * 3)::text, p_words, p_live, p_vault, now())
  on conflict ("userId", date) do update set
    "guessedWords" = excluded."guessedWords", "liveScore" = excluded."liveScore", "vaultScore" = excluded."vaultScore";
$$;
create function pg_temp.keys() returns text[] language sql as $$
  select coalesce(array_agg(achievement_key order by achievement_key), '{}')
  from private.qualified_achievements('a0000000-0000-4000-8000-000000000031', 'hex');
$$;
create function pg_temp.total(p_metric text) returns int language sql as $$
  select count(*)::int from private.hex_events('a0000000-0000-4000-8000-000000000031') where metric = p_metric;
$$;

-- Magaling is 15 points, Bathala is 90
select pg_temp.play(1, 'dalawin', 14);
select is(pg_temp.keys(), array['pangrams-1'], '14 points is one short of Magaling');
select pg_temp.play(1, 'dalawin,wala', 15);
select is(pg_temp.keys(), array['pangrams-1', 'volume-1'], '15 points reaches Magaling');
select pg_temp.play(1, 'dalawin,dalawin,zzzz,wala', 90);
select is(pg_temp.keys(), array['pangrams-1', 'volume-1'], 'repeated, unknown and overclaimed points do not count');
select is(pg_temp.total('pangrams'), 1, 'a repeated pangram counts once');
select pg_temp.play(1, 'dalawin,wala', null, 15);
select is(pg_temp.keys(), array['volume-1'], 'Vault points earn First Magaling but no pangram');

-- Live and Vault points in one round
select pg_temp.play(1, 'dalawin,wala,' || repeat('a', 72), 15, 72);
select is(pg_temp.total('streak'), 1, 'live points alone reach Magaling');
select is(pg_temp.total('bathala'), 0, 'Vault points do not help reach Bathala');
select is(pg_temp.total('pangrams'), 0, 'an old round with live and Vault words cannot prove a live pangram');
select pg_temp.play(1, 'dalawin,wala,' || repeat('a', 72), 1, 86);
select is(pg_temp.total('streak'), 0, 'Magaling reached in the Vault does not start a streak');
select pg_temp.play(1, 'dalawin,wala,' || repeat('a', 72), 87, 86);
select is(pg_temp.total('streak'), 0, 'live points cannot be more than the words allow');

-- Bathala
select pg_temp.play(1, 'dalawin,' || repeat('a', 72), 86);
select ok(not 'bathala-1' = any (pg_temp.keys()), '86 points is not Bathala');
select pg_temp.play(1, 'dalawin,daliwan,wala,' || repeat('a', 72), 101);
select ok('bathala-1' = any (pg_temp.keys()), 'every word reaches Bathala');

-- Streaks follow published rounds, not calendar days
select pg_temp.play(2, 'dalawin,wala', 15);
select ok(not 'streak-3' = any (pg_temp.keys()), 'two rounds is not a streak badge');
select pg_temp.play(4, 'dalawin,daliwan,wala,' || repeat('a', 72), 101);
select ok(not 'streak-3' = any (pg_temp.keys()), 'a missed round breaks the streak');
select pg_temp.play(3, 'dalawin,daliwan,wala,' || repeat('a', 72), 101);
select ok('streak-3' = any (pg_temp.keys()), 'filling the gap earns three in a row');
select ok(not 'bathala-streak-3' = any (pg_temp.keys()), 'a round at Magaling breaks a Bathala streak');
select pg_temp.play(5, 'dalawin,daliwan,wala,' || repeat('a', 72), 101);
select ok('bathala-streak-3' = any (pg_temp.keys()), 'three Bathala rounds in a row earn the streak');

-- Pangrams add up across rounds: 2 + 1 + 2 + 2 + 2
select is(pg_temp.total('pangrams'), 9, 'counts every pangram in a round');
select ok(not 'pangrams-10' = any (pg_temp.keys()), 'nine pangrams is not 10 Pangrams');
select pg_temp.play(6, 'dalawin', 14);
select ok('pangrams-10' = any (pg_temp.keys()), 'the tenth pangram earns the badge');

-- Times
select is((select earned_at from private.qualified_achievements('a0000000-0000-4000-8000-000000000031', 'hex') where achievement_key = 'pangrams-10'), null, 'old rounds give no date');
update public."saltong-hex-user-rounds" set "livePangramTimes" = array['2027-01-05 10:00+08'::timestamptz, '2027-01-05 11:00+08'] where "userId" = 'a0000000-0000-4000-8000-000000000031' and date = (date '1999-01-01' + 18)::text;
select is((select earned_at from private.qualified_achievements('a0000000-0000-4000-8000-000000000031', 'hex') where achievement_key = 'pangrams-10'), '2027-01-05 10:00+08'::timestamptz, 'a saved time dates the badge');
select is(pg_temp.total('pangrams'), 10, 'saved times cannot outnumber the pangrams found');

select * from finish();
rollback;
