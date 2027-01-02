begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

-- Two players share a group. A third is outside it.
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'access-a@example.test'),
  ('a0000000-0000-4000-8000-000000000002', 'access-b@example.test'),
  ('a0000000-0000-4000-8000-000000000003', 'access-c@example.test');
insert into public.profiles (id, username) values
  ('a0000000-0000-4000-8000-000000000001', 'access-a'),
  ('a0000000-0000-4000-8000-000000000002', 'access-b'),
  ('a0000000-0000-4000-8000-000000000003', 'access-c');
insert into public."saltong-rounds" (mode, date, word, "roundId")
  values ('classic', '1999-01-01', 'abaka', 900001), ('classic', '1999-01-02', 'bahay', 900002);
insert into public."saltong-hex-rounds" (date, "roundId") values ('1999-01-01', 900001);
insert into public."saltong-user-rounds" ("userId", "startedAt", answer, date, mode, "solvedTurn") values
  ('a0000000-0000-4000-8000-000000000001', now(), 'abaka', '1999-01-01', 'classic', 2),
  ('a0000000-0000-4000-8000-000000000002', now(), 'abaka', '1999-01-01', 'classic', 3);
insert into public."saltong-hex-user-rounds" ("userId", date, "liveScore") values
  ('a0000000-0000-4000-8000-000000000001', '1999-01-01', 10),
  ('a0000000-0000-4000-8000-000000000002', '1999-01-01', 20);
insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId") values
  ('a0000000-0000-4000-8000-000000000001', '1999-01-01', 'easy', 1),
  ('a0000000-0000-4000-8000-000000000002', '1999-01-01', 'easy', 1);
insert into public."mathinik-user-rounds" ("userId", date, "roundId") values
  ('a0000000-0000-4000-8000-000000000002', '1999-01-01', 1);
insert into public."user-game-stats" ("userId", "gameId") values
  ('a0000000-0000-4000-8000-000000000002', 'sudoku');
insert into public.groups (id, name, "createdBy", "inviteCode")
  values ('a0000000-0000-4000-8000-0000000000aa', 'Access test', 'a0000000-0000-4000-8000-000000000001', 'access-test');
insert into public.group_members ("groupId", "userId", role) values
  ('a0000000-0000-4000-8000-0000000000aa', 'a0000000-0000-4000-8000-000000000002', 'member')
  on conflict do nothing;

create function pg_temp.as_player(p_id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

select pg_temp.as_player('a0000000-0000-4000-8000-000000000001');
select results_eq('select count(*)::int from public."saltong-user-rounds"', array[1], 'sees only own word rounds');
select results_eq('select count(*)::int from public."saltong-hex-user-rounds"', array[1], 'sees only own Hex rounds');
select results_eq('select count(*)::int from public."sudoku-user-rounds"', array[1], 'sees only own Sudoku rounds');
select results_eq('select count(*)::int from public."mathinik-user-rounds"', array[0], 'sees no other Mathinik rounds');
select results_eq('select count(*)::int from public."user-game-stats"', array[0], 'sees no other game stats');
select lives_ok($$insert into public."saltong-user-rounds" ("userId", "startedAt", answer, date, mode)
  values ('a0000000-0000-4000-8000-000000000001', now(), '', '1999-01-02', 'classic')$$, 'can add own word round');
select throws_ok($$insert into public."saltong-user-rounds" ("userId", "startedAt", answer, date, mode)
  values ('a0000000-0000-4000-8000-000000000002', now(), '', '1999-01-02', 'classic')$$, '42501', null, 'cannot add a word round for someone else');
select throws_ok($$insert into public."saltong-hex-user-rounds" ("userId", date)
  values ('a0000000-0000-4000-8000-000000000003', '1999-01-01')$$, '42501', null, 'cannot add a Hex round for someone else');
select lives_ok($$insert into public."saltong-hex-user-rounds" ("userId", date, "liveScore")
  values ('a0000000-0000-4000-8000-000000000001', '1999-01-01', 12)
  on conflict ("userId", date) do update set "liveScore" = excluded."liveScore"$$, 'can update own Hex round');
select throws_ok($$insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId")
  values ('a0000000-0000-4000-8000-000000000001', '1999-01-02', 'easy', 2)$$, '42501', null, 'cannot write Sudoku rounds directly');
select throws_ok('delete from public."saltong-user-rounds"', '42501', null, 'cannot delete rounds');
select throws_ok('truncate public."saltong-user-rounds"', '42501', null, 'cannot empty the table');

select results_eq($$select count(*)::int from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, array[2], 'a member sees the whole word leaderboard');
select results_eq($$select "solvedTurn" from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, array[2, 3], 'results are ordered by guesses');
select results_eq($$select "liveScore" from public.get_group_members_hex_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01')$$, array[20, 12], 'a member sees the whole Hex leaderboard');

reset role; select pg_temp.as_player('a0000000-0000-4000-8000-000000000003');
select is_empty($$select * from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, 'an outsider sees no word leaderboard');
select is_empty($$select * from public.get_group_members_hex_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01')$$, 'an outsider sees no Hex leaderboard');

reset role; update public.groups set "isPublic" = true where id = 'a0000000-0000-4000-8000-0000000000aa';
select pg_temp.as_player('a0000000-0000-4000-8000-000000000003');
select results_eq($$select count(*)::int from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, array[2], 'any player sees a public group leaderboard');

reset role; select set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon;
select throws_ok('select * from public."saltong-user-rounds"', '42501', null, 'signed out: no word rounds');
select throws_ok('select * from public."sudoku-user-rounds"', '42501', null, 'signed out: no Sudoku rounds');
select throws_ok('select * from public."user-game-stats"', '42501', null, 'signed out: no game stats');
select is_empty($$select * from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, 'signed out: no leaderboard');

reset role; select set_config('request.jwt.claims', '{"role":"service_role"}', true); set local role service_role;
select results_eq($$select count(*)::int from public.get_group_members_rounds('a0000000-0000-4000-8000-0000000000aa', '1999-01-01', 'classic')$$, array[2], 'the server sees the leaderboard');

reset role;
select * from finish();
rollback;
