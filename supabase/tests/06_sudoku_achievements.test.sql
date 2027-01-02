begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000051', 'sudoku@example.test');

create function pg_temp.solve(p_day int, p_mode text default 'easy', p_live boolean default true)
returns void language sql as $$
  insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId", "completedAt", "solvedLive")
  values ('a0000000-0000-4000-8000-000000000051', date '2026-09-01' + p_day, p_mode, p_day,
    (date '2026-09-01' + p_day + time '12:00') at time zone 'Asia/Manila', p_live);
$$;
create function pg_temp.keys() returns text[] language sql as $$
  select coalesce(array_agg(achievement_key order by achievement_key), '{}')
  from private.qualified_achievements('a0000000-0000-4000-8000-000000000051', 'sudoku');
$$;

insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId")
  values ('a0000000-0000-4000-8000-000000000051', '2026-09-01', 'easy', 11);
select is(pg_temp.keys(), '{}', 'an unfinished round counts for nothing');
select pg_temp.solve(1, 'easy');
select is(pg_temp.keys(), array['volume-1'], 'one solve earns First Solve');

-- Streaks mix difficulties
select pg_temp.solve(2, 'medium'); select pg_temp.solve(3, 'easy'); select pg_temp.solve(3, 'medium');
select pg_temp.solve(4, 'easy'); select pg_temp.solve(5, 'easy'); select pg_temp.solve(6, 'easy');
select is(pg_temp.keys(), array['volume-1'], 'seven solves in six days is not a seven-day streak');
select pg_temp.solve(7, 'easy', false);
select is(pg_temp.keys(), array['volume-1'], 'a Vault solve does not add a day');
select pg_temp.solve(7, 'medium');
select is(pg_temp.keys(), array['streak-7', 'volume-1'], 'seven days in a row, at any difficulty');
select pg_temp.solve(20, 'hard', false);
select ok('volume-10' = any (pg_temp.keys()), 'the same day at two difficulties counts as two solves');

-- Difficulty Tour
select ok(not 'difficulty-tour' = any (pg_temp.keys()), 'three difficulties is not the tour');
select pg_temp.solve(21, 'bathala', false);
select ok('difficulty-tour' = any (pg_temp.keys()), 'the fourth difficulty finishes the tour, Vault included');
select is((select mode from private.qualified_achievements('a0000000-0000-4000-8000-000000000051', 'sudoku') where achievement_key = 'difficulty-tour'), 'bathala', 'the tour is dated to the last difficulty');

-- Bathala streak
select pg_temp.solve(n, 'bathala') from generate_series(30, 35) n;
select pg_temp.solve(36, 'hard');
select ok(not 'bathala-streak-7' = any (pg_temp.keys()), 'a Hard day does not continue a Bathala streak');
select pg_temp.solve(36, 'bathala');
select ok('bathala-streak-7' = any (pg_temp.keys()), 'seven Bathala days in a row');
select ok(not 'hard-no-hints' = any (pg_temp.keys()), 'a solve without hint tracking earns no no-hints badge');

-- Saving
delete from public."sudoku-user-rounds" where "userId" = 'a0000000-0000-4000-8000-000000000051';
create function pg_temp.save(p_day int, p_grid text, p_ref int, p_hints int default 0) returns jsonb language sql as $$
  select public.save_sudoku_round('a0000000-0000-4000-8000-000000000051', (now() at time zone 'Asia/Manila')::date + p_day,
    'easy', 1, p_grid, now() + interval '1 day', 60, p_hints, 2, ('00000000-0000-4000-8000-0000000002' || lpad(p_ref::text, 2, '0'))::uuid);
$$;
set local role service_role;
select is(pg_temp.save(0, repeat('1', 81), 1) -> 'unlocked', '[{"key": "volume-1", "scope": "sudoku"}]', 'a solve saves and earns its badge');
select is(pg_temp.save(0, repeat('1', 81), 1) -> 'unlocked', '[{"key": "volume-1", "scope": "sudoku"}]', 'a retry returns the same badge');
select is(pg_temp.save(0, repeat('2', 81), 2, 5) -> 'round' ->> 'hintCount', '0', 'a second solve does not replace the first');
select is(pg_temp.save(0, repeat('1', 81), 2) -> 'unlocked', '[]', 'and announces nothing');
select is(pg_temp.save(0, repeat('1', 81), 1) -> 'round' ->> 'solvedLive', 'true', 'a solve today is live');
select is(pg_temp.save(-1, repeat('1', 81), 3) -> 'round' ->> 'solvedLive', 'false', 'a solve of an older round is not');
select ok((pg_temp.save(0, repeat('1', 81), 1) -> 'round' ->> 'startedAt')::timestamptz <= now(), 'the start time cannot be in the future');
select is(pg_temp.save(0, repeat('1', 81), 1) -> 'round' ->> 'cells', repeat('1000', 81), 'stores the grid');
select is(pg_temp.save(1, repeat('1', 81), 4) ->> 'status', 'invalid', 'tomorrow''s round cannot be saved');
select is(pg_temp.save(0, repeat('1', 80) || '0', 4) ->> 'status', 'invalid', 'an unfinished grid is rejected');

reset role; set local role authenticated;
select throws_ok($$select public.save_sudoku_round('a0000000-0000-4000-8000-000000000051', '2026-09-01', 'easy', 1, repeat('1', 81), now(), 0, 0, 0, gen_random_uuid())$$, '42501', null, 'a browser cannot call it directly');
reset role;
delete from auth.users where id = 'a0000000-0000-4000-8000-000000000051';
select is_empty($$select 1 from public."sudoku-user-rounds" where "userId" = 'a0000000-0000-4000-8000-000000000051'$$, 'deleting an account deletes its rounds');
select is_empty($$select 1 from public.user_achievements where user_id = 'a0000000-0000-4000-8000-000000000051'$$, 'and its badges');
select * from finish();
rollback;
