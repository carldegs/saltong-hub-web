begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000011', 'word-a@example.test'),
  ('a0000000-0000-4000-8000-000000000012', 'word-b@example.test');

-- 120 puzzles on past dates that the sample data doesn't use.
insert into public."saltong-rounds" (mode, date, word, "roundId")
select m.mode, d::date::text, m.word, 800000 + (d::date - date '1999-01-01')
from (values ('classic', 'bahay'), ('mini', 'bata'), ('max', 'pagkain')) m(mode, word),
  generate_series(date '1999-01-01', date '1999-05-01', interval '1 day') d;

-- Saves a win on day `p_day` of 1999 on guess `p_turn`.
create function pg_temp.win(p_day int, p_turn int, p_mode text default 'classic', p_live boolean default true, p_user text default 'a0000000-0000-4000-8000-000000000011')
returns void language sql as $$
  insert into public."saltong-user-rounds" ("userId", "startedAt", "endedAt", answer, date, mode, grid, "isCorrect", "solvedLive", "solvedTurn")
  select p_user::uuid, now(), (r.date::date + time '12:00') at time zone 'Asia/Manila', r.word, r.date, r.mode,
    repeat(repeat('x', length(r.word)), p_turn - 1) || r.word, true, p_live, p_turn
  from public."saltong-rounds" r
  where r.mode = p_mode and r.date = (date '1998-12-31' + p_day)::text;
$$;
create function pg_temp.keys(p_scope text default 'classic') returns text[] language sql as $$
  select coalesce(array_agg(achievement_key order by achievement_key), '{}')
  from private.qualified_achievements('a0000000-0000-4000-8000-000000000011', p_scope);
$$;

select is(pg_temp.keys(), '{}', 'a new player qualifies for nothing');

-- Wins that don't count
insert into public."saltong-user-rounds" ("userId", "startedAt", answer, date, mode, grid, "isCorrect", "solvedLive", "solvedTurn") values
  ('a0000000-0000-4000-8000-000000000011', now(), 'bahay', '1999-04-01', 'classic', 'xxxxxyyyyy', true, true, 2),
  ('a0000000-0000-4000-8000-000000000011', now(), 'bahay', '1999-04-02', 'classic', repeat('x', 30) || 'bahay', true, true, 1),
  ('a0000000-0000-4000-8000-000000000011', now(), 'bahay', '1999-04-03', 'classic', 'bahayxxxxxbahay', true, true, 3),
  ('a0000000-0000-4000-8000-000000000011', now(), 'bahay', '1999-04-04', 'classic', null, true, true, 1),
  ('a0000000-0000-4000-8000-000000000011', now(), 'bahay', '1999-04-05', 'classic', repeat('x', 30), false, false, null);
select is(pg_temp.keys(), '{}', 'claims without proof, and losses, count for nothing');

select pg_temp.win(1, 4);
select is(pg_temp.keys(), array['volume-1'], 'the first win earns First Win');
select is(pg_temp.keys('mini'), '{}', 'a Classic win does nothing for Mini');
select is((select earned_at from private.qualified_achievements('a0000000-0000-4000-8000-000000000011', 'classic')),
  '1999-01-01 12:00+08'::timestamptz, 'the badge is dated to the win');

-- Streaks: six days, then a seventh
select pg_temp.win(n, 4) from generate_series(2, 6) n;
select is(pg_temp.keys(), array['volume-1'], 'six days in a row is not a streak badge');
select pg_temp.win(8, 4); select pg_temp.win(9, 4);
select is(pg_temp.keys(), array['volume-1'], 'a missed day breaks the streak');
select pg_temp.win(7, 4, p_live => false);
select is(pg_temp.keys(), array['volume-1'], 'a Vault win does not repair a streak');
update public."saltong-user-rounds" set "solvedLive" = true where "userId" = 'a0000000-0000-4000-8000-000000000011' and date = '1999-01-07';
select is(pg_temp.keys(), array['streak-7', 'volume-1'], 'a late save that completes seven days earns the streak');
select is((select puzzle_date from private.qualified_achievements('a0000000-0000-4000-8000-000000000011', 'classic') where achievement_key = 'streak-7'),
  date '1999-01-07', 'the streak is dated to its seventh day');

-- Counts: 9 so far, then the tenth in the Vault
select ok(not 'volume-10' = any (pg_temp.keys()), 'nine wins is not 10 Wins');
select pg_temp.win(20, 4, p_live => false);
select ok('volume-10' = any (pg_temp.keys()), 'a Vault win counts toward 10 Wins');

-- Guess badges
select ok(not 'last-guess' = any (pg_temp.keys()), 'guess 4 is not the last guess');
select pg_temp.win(21, 6, p_live => false);
select ok(not 'last-guess' = any (pg_temp.keys()), 'a Vault win does not earn Last Guess');
select pg_temp.win(22, 6);
select ok('last-guess' = any (pg_temp.keys()), 'Classic: guess 6 earns Last Guess');
select pg_temp.win(1, 4, 'mini');
select ok(not 'last-guess' = any (pg_temp.keys('mini')), 'Mini: guess 4 is not the last');
select pg_temp.win(2, 5, 'mini');
select ok('last-guess' = any (pg_temp.keys('mini')), 'Mini: guess 5 earns Last Guess');
select pg_temp.win(1, 7, 'max');
select ok(not 'last-guess' = any (pg_temp.keys('max')), 'Max: guess 7 is not the last');
select pg_temp.win(2, 8, 'max');
select ok('last-guess' = any (pg_temp.keys('max')), 'Max: guess 8 earns Last Guess');

select pg_temp.win(30 + n * 2, 3) from generate_series(1, 9) n;
select ok(not 'three-or-fewer' = any (pg_temp.keys()), 'nine quick wins is not Three or Fewer');
select pg_temp.win(60, 1, p_live => false);
select ok(not 'first-guess-1' = any (pg_temp.keys()), 'a Vault first guess does not earn Tsamba!');
select pg_temp.win(61, 1);
select ok('first-guess-1' = any (pg_temp.keys()), 'a live first guess earns Tsamba!');
select ok('three-or-fewer' = any (pg_temp.keys()), 'the tenth quick win earns Three or Fewer');
select ok(not 'first-guess-10' = any (pg_temp.keys()), 'one first guess is not ten');

-- Older rounds may have no finish time
update public."saltong-user-rounds" set "endedAt" = null where "userId" = 'a0000000-0000-4000-8000-000000000011' and mode = 'classic' and date = '1999-01-01';
select is((select earned_at from private.qualified_achievements('a0000000-0000-4000-8000-000000000011', 'classic') where achievement_key = 'volume-1'), null, 'a badge has no date when its round has no finish time');
select isnt((select earned_at from private.qualified_achievements('a0000000-0000-4000-8000-000000000011', 'classic') where achievement_key = 'volume-10'), null, 'later badges still get their date');

-- Awards
create temp table first_save as
  select * from private.evaluate_achievements('a0000000-0000-4000-8000-000000000011', array['classic', 'mini'], '00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from first_save), 8, 'a save awards everything newly earned, in both scopes');
select is((select count(*)::int from private.evaluate_achievements('a0000000-0000-4000-8000-000000000011', array['classic', 'mini'], '00000000-0000-4000-8000-00000000000a')), 8, 'a retry returns the same badges');
select is((select count(*)::int from private.evaluate_achievements('a0000000-0000-4000-8000-000000000011', array['classic', 'mini'], '00000000-0000-4000-8000-00000000000b')), 0, 'the next save earns nothing new');
select is((select count(*)::int from public.user_achievements where user_id = 'a0000000-0000-4000-8000-000000000011'), 8, 'nothing is awarded twice');

-- Access
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000012","role":"authenticated"}', true);
set local role authenticated;
select is_empty('select * from public.user_achievements', 'a player cannot see badges of others');
select throws_ok($$insert into public.user_achievements (user_id, scope_key, achievement_key)
  values ('a0000000-0000-4000-8000-000000000012', 'classic', 'volume-1')$$, '42501', null, 'a player cannot award themselves');
select throws_ok($$select private.evaluate_achievements('a0000000-0000-4000-8000-000000000012', array['classic'])$$, '42501', null, 'a player cannot run the evaluator');

reset role;
-- One unreadable old round must not stop a new one from saving.
insert into public."saltong-rounds" (mode, date, word, "roundId")
  values ('classic', '2024-02-30', 'abcde', 99999);
insert into public."saltong-user-rounds" ("userId", mode, date, grid, answer, "isCorrect", "startedAt")
  select user_id, 'classic', '2024-02-30', 'abcde', 'abcde', true, now()
  from public.user_achievements limit 1;
select lives_ok(
  $$select private.evaluate_achievements(
      (select "userId" from public."saltong-user-rounds" where date = '2024-02-30'), array['classic'])$$,
  'a round that can''t be read does not raise an error');

select * from finish();
rollback;
