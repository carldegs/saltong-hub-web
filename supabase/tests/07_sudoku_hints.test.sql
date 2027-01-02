begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email)
  select ('a0000000-0000-4000-8000-00000000006' || n)::uuid, 'hints-' || n || '@example.test' from generate_series(1, 6) n;
create function pg_temp.player(n int) returns uuid language sql as $$ select ('a0000000-0000-4000-8000-00000000006' || n)::uuid $$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Asia/Manila')::date $$;
create function pg_temp.start(n int, p_mode text, p_day int default 0) returns text language sql as $$
  select public.start_sudoku_round(pg_temp.player(n), pg_temp.today() + p_day, p_mode, 1) ->> 'status' $$;
create function pg_temp.hint(n int, p_mode text, p_day int default 0) returns text language sql as $$
  select public.record_sudoku_hint(pg_temp.player(n), pg_temp.today() + p_day, p_mode, 1) ->> 'status' $$;
create function pg_temp.solve(n int, p_mode text, p_hints int default 0, p_day int default 0) returns boolean language sql as $$
  select (public.save_sudoku_round(pg_temp.player(n), pg_temp.today() + p_day, p_mode, 1, repeat('1', 81), now(), 50, p_hints, 0, gen_random_uuid())
    -> 'unlocked') @> jsonb_build_array(jsonb_build_object('scope', 'sudoku', 'key', p_mode || '-no-hints')) $$;
set local role service_role;

select is(pg_temp.start(1, 'hard'), 'saved', 'starts tracking');
select ok(pg_temp.solve(1, 'hard'), 'Hard with no hints earns its badge');
select is(pg_temp.start(1, 'bathala'), 'saved', 'starts the next difficulty');
select ok(pg_temp.solve(1, 'bathala'), 'Bathala with no hints earns its own badge');

select is(pg_temp.start(2, 'hard'), 'saved', 'starts tracking');
select is(pg_temp.hint(2, 'hard'), 'saved', 'records a hint');
select is(pg_temp.start(2, 'hard'), 'saved', 'opening an empty board again is fine');
select ok(not pg_temp.solve(2, 'hard'), 'a recorded hint blocks the badge, even if the solve says none');
select is((select "hintCount" from public."sudoku-user-rounds" where "userId" = pg_temp.player(2)), 1, 'the recorded hint is kept');

select ok(not pg_temp.solve(3, 'hard'), 'a solve without tracking earns no badge');
select is(pg_temp.hint(4, 'hard') || pg_temp.start(4, 'hard'), 'savedsaved', 'a hint before tracking starts');
select ok(not pg_temp.solve(4, 'hard'), 'still blocks the badge');
select is(pg_temp.start(5, 'hard'), 'saved', 'starts tracking');
select ok(not pg_temp.solve(5, 'hard', 2), 'hints counted on the device block the badge');

select is(pg_temp.start(6, 'hard', -1), 'invalid', 'older rounds are not tracked');
select is(pg_temp.hint(6, 'hard', 1), 'invalid', 'a future round has no hints');
select is(pg_temp.hint(1, 'hard'), 'saved', 'a hint after solving is ignored');
select is((select "firstHintAt" from public."sudoku-user-rounds" where "userId" = pg_temp.player(1) and mode = 'hard'), null, 'and changes nothing');

reset role;
select * from finish();
rollback;
