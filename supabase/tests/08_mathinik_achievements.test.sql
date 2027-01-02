begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000071', 'mathinik@example.test');
create function pg_temp.solve(p_day int, p_operations int default 5, p_live boolean default true)
returns void language sql as $$
  insert into public."mathinik-user-rounds" ("userId", date, "roundId", "completedAt", "solvedLive", "operationCount")
  values ('a0000000-0000-4000-8000-000000000071', date '2026-09-01' + p_day, p_day,
    (date '2026-09-01' + p_day + time '12:00') at time zone 'Asia/Manila', p_live, p_operations);
$$;
create function pg_temp.keys() returns text[] language sql as $$
  select coalesce(array_agg(achievement_key order by achievement_key), '{}')
  from private.qualified_achievements('a0000000-0000-4000-8000-000000000071', 'mathinik');
$$;

insert into public."mathinik-user-rounds" ("userId", date, "roundId") values ('a0000000-0000-4000-8000-000000000071', '2026-09-01', 11);
select is(pg_temp.keys(), '{}', 'an unfinished round counts for nothing');
select pg_temp.solve(1, 4);
select is(pg_temp.keys(), array['volume-1'], 'four operations earns First Exact Solve only');
select pg_temp.solve(2, 3, false);
select is(pg_temp.keys(), array['volume-1'], 'a three-step solve in the Vault does not count');
select pg_temp.solve(n) from generate_series(3, 8) n;
select is(pg_temp.keys(), array['volume-1'], 'six live days in a row is not a streak badge');
select pg_temp.solve(9);
select is(pg_temp.keys(), array['streak-7', 'volume-1'], 'the seventh day earns it');
select pg_temp.solve(20, null, false);
select is(pg_temp.keys(), array['streak-7', 'volume-1', 'volume-10'], 'a Vault solve counts toward 10 Exact Solves');
select pg_temp.solve(30, 3);
select ok('three-steps' = any (pg_temp.keys()), 'three live operations earns Three-Step Solve');

delete from public."mathinik-user-rounds" where "userId" = 'a0000000-0000-4000-8000-000000000071';
create function pg_temp.save(p_day int, p_operations int, p_ref int) returns jsonb language sql as $$
  select public.save_mathinik_round('a0000000-0000-4000-8000-000000000071', (now() at time zone 'Asia/Manila')::date + p_day,
    1, '1 + 1 = 2', p_operations, now() + interval '1 day', ('00000000-0000-4000-8000-0000000003' || lpad(p_ref::text, 2, '0'))::uuid);
$$;
insert into public."mathinik-user-rounds" ("userId", date, "roundId", "completedAt", "solvedLive", "operationCount")
  values ('a0000000-0000-4000-8000-000000000071', (now() at time zone 'Asia/Manila')::date - 2, 1, now() - interval '2 days', true, 5);
update public."mathinik-user-rounds" set "startedAt" = now() - interval '2 days' where "userId" = 'a0000000-0000-4000-8000-000000000071';
set local role service_role;
select is(pg_temp.save(0, 4, 1) -> 'unlocked', '[{"key": "volume-1", "scope": "mathinik"}]', 'a solve saves and earns its badge');
select is(pg_temp.save(0, 4, 1) -> 'unlocked', '[{"key": "volume-1", "scope": "mathinik"}]', 'a retry returns the same badge');
select is(pg_temp.save(0, 5, 2) -> 'round' ->> 'operationCount', '4', 'a longer solve does not replace a shorter one');
select is(pg_temp.save(0, 5, 2) -> 'unlocked', '[]', 'and earns nothing');
select is(pg_temp.save(0, 3, 5) -> 'unlocked', '[{"key": "three-steps", "scope": "mathinik"}]', 'a shorter solve the same day earns Three-Step Solve');
select is(pg_temp.save(0, 3, 5) -> 'round' ->> 'operationCount', '3', 'and replaces the longer one');
select is(pg_temp.save(-2, 2, 6) -> 'round' ->> 'operationCount', '5', 'a live round cannot be improved on a later day');
select is(pg_temp.save(-2, 2, 6) -> 'unlocked', '[]', 'so that earns nothing');
select is(pg_temp.save(0, 4, 1) -> 'round' ->> 'solvedLive', 'true', 'a solve today is live');
select is(pg_temp.save(-1, 2, 3) -> 'round' ->> 'solvedLive', 'false', 'a solve of an older round is not');
select is(pg_temp.save(-1, 2, 3) -> 'unlocked', '[]', 'so two operations earns nothing there');
select is(pg_temp.save(-1, 1, 7) -> 'round' ->> 'operationCount', '1', 'a Vault round can still be improved');
select ok((pg_temp.save(0, 4, 1) -> 'round' ->> 'startedAt')::timestamptz <= now(), 'the start time cannot be in the future');
select is(pg_temp.save(1, 2, 4) ->> 'status', 'invalid', 'tomorrow''s round cannot be saved');

reset role; set local role authenticated;
select throws_ok($$select public.save_mathinik_round('a0000000-0000-4000-8000-000000000071', '2026-09-01', 1, '', 1, now(), gen_random_uuid())$$, '42501', null, 'a browser cannot call it directly');
select throws_ok($$insert into public."mathinik-user-rounds" ("userId", date, "roundId") values ('a0000000-0000-4000-8000-000000000071', '2026-09-02', 1)$$, '42501', null, 'or write a round itself');
reset role;
delete from auth.users where id = 'a0000000-0000-4000-8000-000000000071';
select is_empty($$select 1 from public."mathinik-user-rounds" where "userId" = 'a0000000-0000-4000-8000-000000000071'$$, 'deleting an account deletes its rounds');
select * from finish();
rollback;
