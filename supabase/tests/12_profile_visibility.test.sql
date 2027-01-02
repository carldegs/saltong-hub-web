begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000121', 'one@example.test'),
  ('a0000000-0000-4000-8000-000000000122', 'two@example.test');
insert into public.profiles (id, username) values
  ('a0000000-0000-4000-8000-000000000121', 'visibility-one'),
  ('a0000000-0000-4000-8000-000000000122', 'visibility-two');
create function pg_temp.seen(p_name text) returns text language sql security definer as $$
  select visibility from public.profiles where username = p_name $$;

select is(pg_temp.seen('visibility-one'), 'private', 'profiles start as private');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000121", "role": "authenticated"}';
update public.profiles set visibility = 'public' where username = 'visibility-one';
select is(pg_temp.seen('visibility-one'), 'public', 'players can make their own profile public');
update public.profiles set visibility = 'public' where username = 'visibility-two';
select is(pg_temp.seen('visibility-two'), 'private', 'but not someone else''s');
select throws_ok(
  $$ update public.profiles set visibility = 'friends' where username = 'visibility-one' $$,
  '23514', null, 'other values are refused');
insert into public.profiles (id, username, display_name)
values ('a0000000-0000-4000-8000-000000000121', 'visibility-one', 'One')
on conflict (id) do update set username = excluded.username, display_name = excluded.display_name;
select is(pg_temp.seen('visibility-one'), 'public', 'editing the profile keeps the choice');
update public.profiles set visibility = 'private' where username = 'visibility-one';
select is(pg_temp.seen('visibility-one'), 'private', 'players can go back to private');
select throws_ok(
  $$ select public.get_achievements('a0000000-0000-4000-8000-000000000122') $$,
  '42501', null, 'players cannot read badges past the server''s check');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
update public.profiles set visibility = 'public' where username = 'visibility-one';
select is(pg_temp.seen('visibility-one'), 'private', 'visitors cannot change it');
select throws_ok(
  $$ select * from public."saltong-user-stats" $$,
  '42501', null, 'or read stats directly');

select * from finish();
rollback;
