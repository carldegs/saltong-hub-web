begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- An admin owns the group, one player is a member, and one is outside it.
insert into auth.users (id, email) values
  ('b0000000-0000-4000-8000-000000000001', 'group-admin@example.test'),
  ('b0000000-0000-4000-8000-000000000002', 'group-member@example.test'),
  ('b0000000-0000-4000-8000-000000000003', 'group-outsider@example.test');
insert into public.profiles (id, username) values
  ('b0000000-0000-4000-8000-000000000001', 'group-admin'),
  ('b0000000-0000-4000-8000-000000000002', 'group-member'),
  ('b0000000-0000-4000-8000-000000000003', 'group-outsider')
  on conflict do nothing;
-- The group is public so that every role can read it. An update that changes
-- nothing is then caused by the write rules, not by the row being hidden.
insert into public.groups (id, name, "createdBy", "inviteCode", "isPublic")
  values ('b0000000-0000-4000-8000-0000000000aa', 'Policy test', 'b0000000-0000-4000-8000-000000000001', 'policy-test', true);
insert into public.group_members ("groupId", "userId", role) values
  ('b0000000-0000-4000-8000-0000000000aa', 'b0000000-0000-4000-8000-000000000002', 'member');

create function pg_temp.as_player(p_id text, p_invite text default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('request.headers', json_build_object('x-supabase-request-invite-code', p_invite)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.as_guest() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('request.headers', '{}', true);
  perform set_config('role', 'anon', true);
end $$;

-- Settings are saved by the server, so no player changes a group directly.
select pg_temp.as_player('b0000000-0000-4000-8000-000000000001');
select results_eq($$select name from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array['Policy test'], 'an admin can read the group');
select is_empty($$update public.groups set name = 'Changed' where id = 'b0000000-0000-4000-8000-0000000000aa' returning id$$, 'an admin does not update a group directly');
reset role; select pg_temp.as_player('b0000000-0000-4000-8000-000000000002');
select results_eq($$select name from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array['Policy test'], 'a member can read the group');
select is_empty($$update public.groups set name = 'Changed' where id = 'b0000000-0000-4000-8000-0000000000aa' returning id$$, 'a member cannot update the group');
reset role; select pg_temp.as_player('b0000000-0000-4000-8000-000000000003');
select results_eq($$select name from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array['Policy test'], 'an outsider can read a public group');
select is_empty($$update public.groups set name = 'Changed' where id = 'b0000000-0000-4000-8000-0000000000aa' returning id$$, 'an outsider cannot update the group');
reset role; select pg_temp.as_guest();
select results_eq($$select name from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array['Policy test'], 'a signed-out user can read a public group');
select is_empty($$update public.groups set name = 'Changed' where id = 'b0000000-0000-4000-8000-0000000000aa' returning id$$, 'a signed-out user cannot update the group');

reset role; set local role service_role;
select results_eq($$update public.groups set name = 'Saved' where id = 'b0000000-0000-4000-8000-0000000000aa' returning name$$, array['Saved'], 'the server can save group settings');

-- Creating a group.
reset role; select pg_temp.as_player('b0000000-0000-4000-8000-000000000003');
select results_eq($$insert into public.groups (id, name, "createdBy", "inviteCode")
  values ('b0000000-0000-4000-8000-0000000000bb', 'Own group', 'b0000000-0000-4000-8000-000000000003', 'own-group') returning name$$, array['Own group'], 'a player can create a group');
select results_eq($$select role::text from public.group_members where "groupId" = 'b0000000-0000-4000-8000-0000000000bb'$$, array['admin'], 'the creator becomes its admin');
select results_eq($$select "memberCount" from public.groups where id = 'b0000000-0000-4000-8000-0000000000bb'$$, array[1], 'the creator is counted');
select throws_ok($$insert into public.groups (name, "createdBy", "inviteCode")
  values ('Other group', 'b0000000-0000-4000-8000-000000000001', 'other-group')$$, '42501', null, 'a group must belong to the player creating it');
select throws_ok($$insert into public.groups (name, "inviteCode")
  values ('No creator', 'no-creator')$$, '42501', null, 'a group must have a creator');
reset role; select pg_temp.as_guest();
select throws_ok($$insert into public.groups (name, "createdBy", "inviteCode")
  values ('Guest group', 'b0000000-0000-4000-8000-000000000001', 'guest-group')$$, '42501', null, 'a signed-out user cannot create a group');
select throws_ok($$insert into public.groups (name, "inviteCode")
  values ('Guest group', 'guest-group')$$, '42501', null, 'a signed-out user cannot create a group without a creator');

-- Joining with an invite, and leaving, keep the member count right.
reset role; select pg_temp.as_player('b0000000-0000-4000-8000-000000000003');
select throws_ok($$insert into public.group_members ("groupId", "userId", role)
  values ('b0000000-0000-4000-8000-0000000000aa', 'b0000000-0000-4000-8000-000000000003', 'member')$$, '42501', null, 'joining needs an invite');
reset role; select pg_temp.as_player('b0000000-0000-4000-8000-000000000003', 'policy-test');
select lives_ok($$insert into public.group_members ("groupId", "userId", role)
  values ('b0000000-0000-4000-8000-0000000000aa', 'b0000000-0000-4000-8000-000000000003', 'member')$$, 'an outsider can join with an active invite');
select results_eq($$select "memberCount" from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array[3], 'joining raises the member count');
reset role; set local role service_role;
select lives_ok($$delete from public.group_members where "groupId" = 'b0000000-0000-4000-8000-0000000000aa' and "userId" = 'b0000000-0000-4000-8000-000000000003'$$, 'the server can remove a member');
select results_eq($$select "memberCount" from public.groups where id = 'b0000000-0000-4000-8000-0000000000aa'$$, array[2], 'leaving lowers the member count');

reset role;
select * from finish();
rollback;
