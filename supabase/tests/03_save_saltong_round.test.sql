begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000021', 'save-a@example.test'),
  ('a0000000-0000-4000-8000-000000000022', 'save-b@example.test');
create temp table t as select (now() at time zone 'Asia/Manila')::date as today;
delete from public."saltong-user-rounds" u using t where u.mode = 'mini' and u.date >= (today - 1)::text;
delete from public."saltong-rounds" r using t where r.mode = 'mini' and r.date >= (today - 1)::text;
insert into public."saltong-rounds" (mode, date, word, "roundId")
  select 'mini', (today + n)::text, 'bata', 700000 + n from t, generate_series(-1, 1) n;
grant select on t to service_role;

create function pg_temp.save(p_grid text, p_day int default 0, p_ref int default 1, p_user int default 1)
returns jsonb language sql as $$
  select public.save_saltong_round(
    ('a0000000-0000-4000-8000-00000000002' || p_user)::uuid, 'mini', (today + p_day)::text, p_grid,
    ('00000000-0000-4000-8000-0000000000' || lpad(p_ref::text, 2, '0'))::uuid) from t;
$$;
select set_config('request.jwt.claims', '{"role":"service_role"}', true); set local role service_role;

select is(pg_temp.save('isda') ->> 'status', 'saved', 'saves a first guess');
select is(pg_temp.save('isdabuto', p_ref => 2) -> 'round' ->> 'endedAt', null, 'a wrong guess leaves the round open');
select is((pg_temp.save('isda', p_ref => 1)) -> 'round' ->> 'grid', 'isdabuto', 'an earlier save arriving late does not undo guesses');
select is(pg_temp.save('isdaulan', p_ref => 3) ->> 'status', 'conflict', 'an earlier guess cannot change');
select is(pg_temp.save('isdabutobata', p_ref => 4) -> 'round' ->> 'solvedTurn', '3', 'works out the winning guess');
select is((select "solvedLive" from public."saltong-user-rounds" u, t where "userId" = 'a0000000-0000-4000-8000-000000000021' and mode = 'mini' and date = today::text), true, 'a win today is live');
select is((select answer from public."saltong-user-rounds" u, t where "userId" = 'a0000000-0000-4000-8000-000000000021' and mode = 'mini' and date = today::text), 'bata', 'stores the answer once the round ends');
select is(pg_temp.save('isdabutobata', p_ref => 4) -> 'unlocked', '[{"key": "volume-1", "scope": "mini"}]', 'a retry returns the same badge');
select is(pg_temp.save('isdabutobata', p_ref => 5) -> 'unlocked', '[]', 'a new save of the same win does not announce it again');
select is(pg_temp.save('bata', p_ref => 6) ->> 'status', 'conflict', 'a finished round cannot be replaced');
select is(pg_temp.save('isdabutobataulan', p_ref => 7) ->> 'status', 'invalid', 'no guesses after the answer');

select is(pg_temp.save('bata', -1, 8) -> 'round' ->> 'solvedLive', 'false', 'a win on an older round is not live');
select is(pg_temp.save('bata', -1, 8) ->> 'status', 'saved', 'a retry of a one-guess win is accepted');
select ok(not exists (select 1 from public.user_achievements where user_id = 'a0000000-0000-4000-8000-000000000021' and achievement_key = 'first-guess-1'), 'a Vault first guess earns no Tsamba!');
select is(pg_temp.save('bata', 1, 9) ->> 'status', 'invalid', 'tomorrow''s puzzle cannot be played');

select is(pg_temp.save('isdabutoulandilamata', 0, 10, 2) -> 'round' ->> 'isCorrect', 'false', 'five wrong guesses is a loss');
select isnt(pg_temp.save('isdabutoulandilamata', 0, 10, 2) -> 'round' ->> 'endedAt', null, 'a loss ends the round');
select is(pg_temp.save('isdabutoulandilamata', 0, 10, 2) -> 'unlocked', '[]', 'a loss earns nothing');
select is(pg_temp.save('isdabutoulandilamatabata', 0, 11, 2) ->> 'status', 'invalid', 'a sixth guess is too many');
select is(pg_temp.save('BATA', -1, 12, 2) -> 'round' ->> 'grid', 'bata', 'capital letters are fine');
select is(pg_temp.save('bat', -1, 13, 2) ->> 'status', 'invalid', 'partial guesses are rejected');
select is(pg_temp.save('', -1, 13, 2) ->> 'status', 'invalid', 'an empty save is rejected');
select is(pg_temp.save('b4ta', -1, 13, 2) ->> 'status', 'invalid', 'only letters are allowed');
select is(public.save_saltong_round('a0000000-0000-4000-8000-000000000022', 'mega', '2027-01-01', 'bata', gen_random_uuid()) ->> 'status', 'invalid', 'unknown games are rejected');

-- Midnight in the Philippines decides what is live.
select is(((timestamptz '2027-01-02 15:59:59+00') at time zone 'Asia/Manila')::date, date '2027-01-02', '11:59 pm is still today');
select is(((timestamptz '2027-01-02 16:00:00+00') at time zone 'Asia/Manila')::date, date '2027-01-03', 'midnight starts the next day');

reset role; set local role authenticated;
select throws_ok($$select public.save_saltong_round('a0000000-0000-4000-8000-000000000021', 'mini', '2027-01-01', 'bata', gen_random_uuid())$$, '42501', null, 'a browser cannot call it directly');
reset role; set local role anon;
select throws_ok($$select public.save_saltong_round('a0000000-0000-4000-8000-000000000021', 'mini', '2027-01-01', 'bata', gen_random_uuid())$$, '42501', null, 'signed out: cannot call it');
reset role;
select is((select count(*)::int from public."saltong-user-rounds" where "userId" = 'a0000000-0000-4000-8000-000000000021'), 2, 'one row per round');
select * from finish();
rollback;
