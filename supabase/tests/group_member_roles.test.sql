begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- One admin, and two players who are not in the group yet.
insert into auth.users (id, email) values
  ('c0000000-0000-4000-8000-000000000001', 'role-admin@example.test'),
  ('c0000000-0000-4000-8000-000000000002', 'role-player@example.test'),
  ('c0000000-0000-4000-8000-000000000003', 'role-other@example.test');
insert into public.profiles (id, username) values
  ('c0000000-0000-4000-8000-000000000001', 'role-admin'),
  ('c0000000-0000-4000-8000-000000000002', 'role-player'),
  ('c0000000-0000-4000-8000-000000000003', 'role-other')
  on conflict do nothing;
insert into public.groups (id, name, "createdBy", "inviteCode")
  values ('c0000000-0000-4000-8000-0000000000aa', 'Role test', 'c0000000-0000-4000-8000-000000000001', 'role-test');

create function pg_temp.as_player(p_id text, p_invite text default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('request.headers', json_build_object('x-supabase-request-invite-code', p_invite)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.add_member(p_user text, p_role text) returns void language sql as $$
  insert into public.group_members ("groupId", "userId", role)
    values ('c0000000-0000-4000-8000-0000000000aa', p_user::uuid, p_role);
$$;
create function pg_temp.set_role_of(p_user text, p_role text) returns void language sql as $$
  update public.group_members set role = p_role
    where "groupId" = 'c0000000-0000-4000-8000-0000000000aa' and "userId" = p_user::uuid;
$$;
create function pg_temp.role_of(p_user text) returns text language sql as $$
  select role from public.group_members
    where "groupId" = 'c0000000-0000-4000-8000-0000000000aa' and "userId" = p_user::uuid;
$$;

select is(pg_temp.role_of('c0000000-0000-4000-8000-000000000001'), 'admin', 'the creator is an admin');

-- Joining with an invite.
select pg_temp.as_player('c0000000-0000-4000-8000-000000000002', 'role-test');
select throws_ok($$select pg_temp.add_member('c0000000-0000-4000-8000-000000000002', 'admin')$$, '42501', null, 'an invite does not grant the admin role');
select throws_ok($$select pg_temp.add_member('c0000000-0000-4000-8000-000000000003', 'member')$$, '42501', null, 'an invite is only for the player using it');
select lives_ok($$select pg_temp.add_member('c0000000-0000-4000-8000-000000000002', 'member')$$, 'a player can join as a member');
select throws_ok($$select pg_temp.add_member('c0000000-0000-4000-8000-000000000002', 'member')$$, '23505', null, 'joining twice is reported as a duplicate');
select lives_ok($$select pg_temp.set_role_of('c0000000-0000-4000-8000-000000000002', 'admin')$$, 'a member changing a role is ignored');
select is(pg_temp.role_of('c0000000-0000-4000-8000-000000000002'), 'member', 'a member stays a member');

-- Admins manage members.
reset role; select pg_temp.as_player('c0000000-0000-4000-8000-000000000001');
select lives_ok($$select pg_temp.add_member('c0000000-0000-4000-8000-000000000003', 'member')$$, 'an admin can add a player');
select throws_ok($$select pg_temp.set_role_of('c0000000-0000-4000-8000-000000000001', 'member')$$, 'P0001', null, 'the last admin keeps the role');
select lives_ok($$select pg_temp.set_role_of('c0000000-0000-4000-8000-000000000002', 'admin')$$, 'an admin can promote a member');
select is(pg_temp.role_of('c0000000-0000-4000-8000-000000000002'), 'admin', 'the member is promoted');
select lives_ok($$select pg_temp.set_role_of('c0000000-0000-4000-8000-000000000001', 'member')$$, 'an admin can step down when another remains');
select is(pg_temp.role_of('c0000000-0000-4000-8000-000000000001'), 'member', 'the former admin is a member');

-- Deleting a group still removes its last admin.
reset role; set local role service_role;
select lives_ok($$delete from public.groups where id = 'c0000000-0000-4000-8000-0000000000aa'$$, 'the server can delete a group');
select is_empty($$select 1 from public.group_members where "groupId" = 'c0000000-0000-4000-8000-0000000000aa'$$, 'its members are removed');

reset role;
select * from finish();
rollback;
