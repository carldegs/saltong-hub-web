begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000081', 'hub@example.test');
create function pg_temp.me() returns uuid language sql as $$ select 'a0000000-0000-4000-8000-000000000081'::uuid $$;

-- Puzzles on dates the sample data doesn't use. Hex rounds are four days apart.
insert into public."saltong-rounds" (mode, date, word, "roundId")
select m.mode, d::date::text, m.word, 600000 + (d::date - date '1999-01-01')
from (values ('classic', 'bahay'), ('mini', 'bata'), ('max', 'pagkain')) m(mode, word),
  generate_series(date '1999-01-01', date '1999-02-28', interval '1 day') d;
insert into public."saltong-hex-rounds" (date, "rootWord", "centerLetter", "roundId", "maxScore", words)
select (date '1999-01-01' + n * 4)::text, 'dalawin', 'a', 600000 + n, 14, 'dalawin' from generate_series(0, 12) n;

-- Day 1 is January 1, 1999.
create function pg_temp.noon(p_day int) returns timestamptz language sql as $$
  select (date '1998-12-31' + p_day + time '12:00') at time zone 'Asia/Manila' $$;
create function pg_temp.word(p_day int, p_mode text, p_live boolean default true) returns void language sql as $$
  insert into public."saltong-user-rounds" ("userId", "startedAt", "endedAt", answer, date, mode, grid, "isCorrect", "solvedLive", "solvedTurn")
  select pg_temp.me(), now(), pg_temp.noon(p_day), word, date, mode, word, true, p_live, 1
  from public."saltong-rounds" where mode = p_mode and date = (date '1998-12-31' + p_day)::text $$;
create function pg_temp.hex(p_round int, p_reached_on int, p_live boolean default true) returns void language sql as $$
  insert into public."saltong-hex-user-rounds" ("userId", date, "guessedWords", "liveScore", "vaultScore", "magalingAt", "magalingLiveAt")
  values (pg_temp.me(), (date '1998-12-31' + p_round)::text, 'dalawin', case when p_live then 14 end, case when not p_live then 14 end,
    pg_temp.noon(p_reached_on) + interval '5 hours', case when p_live then pg_temp.noon(p_reached_on) + interval '5 hours' end) $$;
create function pg_temp.sudoku(p_day int, p_live boolean default true) returns void language sql as $$
  insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId", "completedAt", "solvedLive")
  values (pg_temp.me(), date '1998-12-31' + p_day, 'easy', 1, pg_temp.noon(p_day), p_live) $$;
create function pg_temp.mathinik(p_day int, p_live boolean default true) returns void language sql as $$
  insert into public."mathinik-user-rounds" ("userId", date, "roundId", "completedAt", "solvedLive")
  values (pg_temp.me(), date '1998-12-31' + p_day, 1, pg_temp.noon(p_day), p_live) $$;
create function pg_temp.keys() returns text[] language sql as $$
  select coalesce(array_agg(achievement_key order by achievement_key), '{}') from private.qualified_achievements(pg_temp.me(), 'hub') $$;
create function pg_temp.has(p_key text) returns boolean language sql as $$ select p_key = any (pg_temp.keys()) $$;
create function pg_temp.total(p_metric text) returns int language sql as $$
  select count(*)::int from private.hub_events(pg_temp.me()) where metric = p_metric $$;

-- Saltong Sweep
select pg_temp.word(1, 'classic'); select pg_temp.word(1, 'mini'); select pg_temp.word(2, 'max');
select is(pg_temp.keys(), '{}', 'three wins over two days is not a sweep');
select pg_temp.word(1, 'max', false);
select is(pg_temp.keys(), '{}', 'a Vault win does not finish a sweep');
select pg_temp.word(2, 'classic'); select pg_temp.word(2, 'mini');
select is(pg_temp.keys(), array['saltong-sweep'], 'all three on one day is a Saltong Sweep');
select is((select puzzle_date from private.qualified_achievements(pg_temp.me(), 'hub')), date '1999-01-02', 'dated to that day');
select pg_temp.word(3, m) from unnest(array['classic', 'mini', 'max']) m;
select pg_temp.word(5, m) from unnest(array['classic', 'mini', 'max']) m;
select ok(not pg_temp.has('saltong-sweep-streak-3'), 'a missed day breaks the sweep streak');
select pg_temp.word(4, m) from unnest(array['classic', 'mini']) m;
select ok(not pg_temp.has('saltong-sweep-streak-3'), 'two of three does not fill the gap');
select pg_temp.word(4, 'max');
select ok(pg_temp.has('saltong-sweep-streak-3'), 'sweeps in a row earn the streak');
select ok(not pg_temp.has('saltong-sweep-streak-7'), 'four in a row is not seven');

-- Hub Explorer and Hub Daily Sweep. Hex round 5 is live on days 5 to 8.
select pg_temp.sudoku(5); select pg_temp.mathinik(5);
select ok(not pg_temp.has('hub-explorer'), 'three games is not Hub Explorer');
select pg_temp.hex(5, 6);
select ok(pg_temp.has('hub-explorer'), 'a fourth game finishes Hub Explorer, on any day');
select is(pg_temp.total('hub_sweeps'), 0, 'Hex reached a day later does not finish the sweep');
select pg_temp.word(6, 'mini'); select pg_temp.sudoku(6);
select is(pg_temp.total('hub_sweeps'), 0, 'still missing Mathinik that day');
select pg_temp.mathinik(6);
select is(pg_temp.total('hub_sweeps'), 1, 'one word game is enough, on the day Hex reached Magaling');
select is((select puzzle_date from private.hub_events(pg_temp.me()) where metric = 'hub_sweeps'), date '1999-01-06', 'even between Hex releases');
select is((select earned_at from private.qualified_achievements(pg_temp.me(), 'hub') where achievement_key = 'hub-sweeps-1'),
  pg_temp.noon(6) + interval '5 hours', 'the last game supplies the time');

-- Counts don't need to be in a row
select pg_temp.hex(r, r), pg_temp.word(r, 'classic'), pg_temp.sudoku(r), pg_temp.mathinik(r) from unnest(array[9, 13, 17]) r;
select is(pg_temp.total('hub_sweeps'), 4, 'four sweeps');
select ok(not pg_temp.has('hub-sweeps-5'), 'four is not five');
select pg_temp.hex(21, 21), pg_temp.word(21, 'classic'), pg_temp.sudoku(21), pg_temp.mathinik(21, false);
select ok(not pg_temp.has('hub-sweeps-5'), 'a Vault solve does not finish a sweep');
select pg_temp.hex(25, 25), pg_temp.word(25, 'classic'), pg_temp.sudoku(25), pg_temp.mathinik(25);
select ok(pg_temp.has('hub-sweeps-5'), 'the fifth, with gaps, earns 5 Hub Daily Sweeps');

-- Older Hex rounds have no time, so the day is unknown
select pg_temp.word(29, 'classic'), pg_temp.sudoku(29), pg_temp.mathinik(29), pg_temp.hex(29, 29);
update public."saltong-hex-user-rounds" set "magalingAt" = null, "magalingLiveAt" = null where "userId" = pg_temp.me();
select is(pg_temp.total('hub_sweeps'), 0, 'a Hex result without a time cannot finish a sweep');
select ok(pg_temp.has('hub-explorer'), 'but still counts toward Hub Explorer');

-- Every badge
select is((select count(*)::int from public.achievement_rules), 132, 'the database has all 132 badges');
select is((select array_agg(scope_key || ' ' || n order by scope_key) from (select scope_key, count(*) n from public.achievement_rules group by 1) x),
  array['classic 18', 'hex 27', 'hub 15', 'mathinik 14', 'max 18', 'mini 18', 'sudoku 22'], 'with the right number in each game');
select * from finish();
rollback;
