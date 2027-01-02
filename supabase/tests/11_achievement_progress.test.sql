begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000101', 'progress@example.test');
create function pg_temp.me() returns uuid language sql as $$ select 'a0000000-0000-4000-8000-000000000101'::uuid $$;
create function pg_temp.day(p_ago int) returns date language sql as $$ select (now() at time zone 'Asia/Manila')::date - p_ago $$;
create function pg_temp.math(p_ago int, p_live boolean default true) returns void language sql as $$
  insert into public."mathinik-user-rounds" ("userId", date, "roundId", "completedAt", "solvedLive")
  values (pg_temp.me(), pg_temp.day(p_ago), 1, now(), p_live) $$;
create function pg_temp.progress(p_scope text, p_metric text) returns text language sql as $$
  select value || ' best ' || best from private.achievement_progress(pg_temp.me()) where scope_key = p_scope and metric = p_metric $$;
create function pg_temp.today(p_key text) returns jsonb language sql as $$
  select public.get_achievements(pg_temp.me()) -> 'today' -> p_key $$;
create function pg_temp.word(p_mode text, p_won boolean) returns void language sql as $$
  insert into public."saltong-rounds" (mode, date, word, "roundId") values (p_mode, pg_temp.day(0)::text, 'bahay', 700000) on conflict do nothing;
  insert into public."saltong-user-rounds" ("userId", "startedAt", "endedAt", answer, date, mode, grid, "isCorrect", "solvedLive", "solvedTurn")
  select pg_temp.me(), now(), now(), word, date, mode, case when p_won then word else repeat('x', length(word)) end, p_won, p_won, 1
  from public."saltong-rounds" where mode = p_mode and date = pg_temp.day(0)::text $$;

select is(public.get_achievements(pg_temp.me()),
  '{"earned": [], "progress": [], "today": {"won": [], "lost": [], "hexDoneEarlier": false}}', 'a new player has nothing yet');

-- Streaks
select pg_temp.math(n) from generate_series(1, 3) n;
select is(pg_temp.progress('mathinik', 'streak'), '3 best 3', 'a streak up to yesterday is still going');
select pg_temp.math(0);
select is(pg_temp.progress('mathinik', 'streak'), '4 best 4', 'today adds to it');
delete from public."mathinik-user-rounds" where date > pg_temp.day(2) and "userId" = pg_temp.me();
select is(pg_temp.progress('mathinik', 'streak'), '0 best 2', 'missing yesterday ends it, and keeps the best');
select pg_temp.math(0);
select is(pg_temp.progress('mathinik', 'streak'), '1 best 2', 'then it starts again');
select pg_temp.math(9, false);
select is(pg_temp.progress('mathinik', 'volume'), '4 best 4', 'a Vault solve adds to the total');
select is(pg_temp.progress('mathinik', 'streak'), '1 best 2', 'but not to the streak');
select is(pg_temp.progress('hub', 'hub_explorer'), '1 best 1', 'hub badges have progress too');

-- Hex streaks follow rounds, not days
insert into public."saltong-hex-rounds" (date, "rootWord", "centerLetter", "roundId", "maxScore", words)
select d::text, 'dalawin', 'a', 700000 + row_number() over (order by d), 14, 'dalawin'
from (select distinct private.hex_live_date(now() - n * interval '1 day') d from generate_series(0, 14) n) x on conflict do nothing;
insert into public."saltong-hex-user-rounds" ("userId", date, "guessedWords", "liveScore", "magalingAt", "magalingLiveAt")
select pg_temp.me(), r.date, r.words, r."maxScore", now() - interval '9 days', now() - interval '9 days'
from public."saltong-hex-rounds" r where r.date < private.hex_live_date(now())::text order by r.date desc limit 2;
select is(pg_temp.progress('hex', 'streak'), '2 best 2', 'the current round does not break a Hex streak');

-- Today
select pg_temp.word('mini', true); select pg_temp.word('max', false);
select is(pg_temp.today('won'), '["mini", "mathinik"]', 'lists what was won today');
select is(pg_temp.today('lost'), '["max"]', 'and the word games that were lost');
insert into public."saltong-hex-user-rounds" ("userId", date, "guessedWords", "liveScore", "magalingAt", "magalingLiveAt")
select pg_temp.me(), r.date, r.words, r."maxScore", now(), now()
from public."saltong-hex-rounds" r where r.date = private.hex_live_date(now())::text;
select ok(pg_temp.today('won') ? 'hex', 'Hex counts on the day it reached Magaling');
update public."saltong-hex-user-rounds" set "magalingLiveAt" = now() - interval '1 day' where "userId" = pg_temp.me();
select ok(not pg_temp.today('won') ? 'hex', 'not on a later day');
select is(pg_temp.today('hexDoneEarlier'), 'true', 'which is listed, since it cannot be finished again');

-- Badges and access
select count(*) from private.evaluate_achievements(pg_temp.me(), array['mathinik']);
select is((select e - 'recordedAt' - 'earnedAt' from jsonb_array_elements(public.get_achievements(pg_temp.me()) -> 'earned') e),
  '{"scope": "mathinik", "key": "volume-1"}', 'lists earned badges');
select ok(public.get_achievements(pg_temp.me())::text !~* 'bahay|dalawin|grid|guess_', 'no answers or guesses');
set local role authenticated;
select throws_ok($$select public.get_achievements('a0000000-0000-4000-8000-000000000101')$$, '42501', null, 'a browser cannot ask for anyone''s progress');
reset role;
select * from finish();
rollback;
