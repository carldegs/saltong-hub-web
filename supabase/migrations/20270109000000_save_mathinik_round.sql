-- Saves exact Mathinik solves and awards their badges. The puzzles are made in
-- the app, so the server checks the equations before calling this.

alter table public."mathinik-user-rounds"
  add column "operationCount" integer check ("operationCount" > 0);
comment on column public."mathinik-user-rounds"."operationCount" is
  'How many operations the exact answer depends on. Leaves out equations that went unused.';

-- Deleting an account deletes its rounds. Older rows aren't checked.
alter table public."mathinik-user-rounds"
  add constraint "mathinik-user-rounds_userId_fkey"
  foreign key ("userId") references auth.users (id) on delete cascade not valid;

insert into public.achievement_rules (scope_key, achievement_key, metric, threshold)
select scope, rule.key, rule.metric, rule.threshold
from unnest(array['mathinik']) scope
cross join (values
  ('volume-1', 'volume', 1),
  ('volume-10', 'volume', 10),
  ('volume-50', 'volume', 50),
  ('volume-100', 'volume', 100),
  ('volume-250', 'volume', 250),
  ('volume-500', 'volume', 500),
  ('volume-1000', 'volume', 1000),
  ('streak-7', 'streak', 7),
  ('streak-30', 'streak', 30),
  ('streak-100', 'streak', 100),
  ('streak-250', 'streak', 250),
  ('streak-500', 'streak', 500),
  ('streak-1000', 'streak', 1000),
  ('three-steps', 'three_steps', 1)
) rule(key, metric, threshold);

create function private.mathinik_events(p_user uuid)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  select m.metric, u.date - date '2000-01-01', 1, null::text, u.date, m.at
  from public."mathinik-user-rounds" u
  cross join lateral (values
    ('volume', true, u."completedAt"),
    ('streak', u."solvedLive", u."completedAt"),
    -- A shorter solve can come after the first one.
    ('three_steps', u."solvedLive" and u."operationCount" <= 3, u."updatedAt")
  ) m(metric, counts, at)
  where u."userId" = p_user and u."completedAt" is not null and m.counts;
$$;

create or replace function private.achievement_events(p_user uuid, p_scope text)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language plpgsql stable
set search_path = ''
as $$
begin
  if p_scope in ('classic', 'mini', 'max') then
    return query select * from private.word_events(p_user, p_scope);
  elsif p_scope = 'hex' then
    return query select * from private.hex_events(p_user);
  elsif p_scope = 'sudoku' then
    return query select * from private.sudoku_events(p_user);
  elsif p_scope = 'mathinik' then
    return query select * from private.mathinik_events(p_user);
  end if;
end;
$$;

-- Saves a solve the server has already checked. Solving the round again keeps the
-- shorter answer and the first finish time. A round solved live can only be
-- improved on its own day. Returns { status, round, unlocked } like the other saves.
create function public.save_mathinik_round(
  p_user uuid, p_date date, p_round_id integer, p_equations text,
  p_operation_count integer, p_started_at timestamptz, p_save_ref uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_round public."mathinik-user-rounds";
  v_unlocked jsonb;
begin
  perform private.lock_player(p_user);

  if p_date > v_today then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public."mathinik-user-rounds" as u
    ("userId", date, "roundId", "startedAt", "completedAt", "updatedAt",
     "solvedLive", equations, "operationCount")
  values (
    p_user, p_date, p_round_id, least(p_started_at, now()), now(), now(),
    p_date = v_today, p_equations, p_operation_count
  )
  on conflict ("userId", date) do update set
    "completedAt" = coalesce(u."completedAt", excluded."completedAt"),
    "updatedAt" = excluded."updatedAt",
    "solvedLive" = case when u."completedAt" is null then excluded."solvedLive" else u."solvedLive" end,
    equations = excluded.equations,
    "operationCount" = excluded."operationCount"
  where u."completedAt" is null
    or (
      (excluded."solvedLive" or not coalesce(u."solvedLive", false))
      and (u."operationCount" is null or excluded."operationCount" < u."operationCount")
    );

  select * into v_round
  from public."mathinik-user-rounds" u where u."userId" = p_user and u.date = p_date;

  select coalesce(jsonb_agg(jsonb_build_object('scope', a.scope_key, 'key', a.achievement_key)), '[]')
  into v_unlocked
  from private.evaluate_achievements(p_user, array['mathinik', 'hub'], p_save_ref) a;

  return jsonb_build_object('status', 'saved', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
end;
$$;

revoke all on function public.save_mathinik_round(uuid, date, integer, text, integer, timestamptz, uuid)
  from public, anon, authenticated;
grant execute on function public.save_mathinik_round(uuid, date, integer, text, integer, timestamptz, uuid)
  to service_role;
revoke all on function private.mathinik_events(uuid) from public, anon, authenticated;
