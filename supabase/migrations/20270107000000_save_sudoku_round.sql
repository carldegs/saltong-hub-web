-- Saves solved Sudoku rounds and awards their badges. The puzzles are made in
-- the app, so the server checks the grid before calling this.

-- Deleting an account deletes its rounds. Older rows aren't checked.
alter table public."sudoku-user-rounds"
  add constraint "sudoku-user-rounds_userId_fkey"
  foreign key ("userId") references auth.users (id) on delete cascade not valid;

insert into public.achievement_rules (scope_key, achievement_key, metric, threshold)
select scope, rule.key, rule.metric, rule.threshold
from unnest(array['sudoku']) scope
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
  ('bathala-streak-7', 'bathala_streak', 7),
  ('bathala-streak-30', 'bathala_streak', 30),
  ('bathala-streak-100', 'bathala_streak', 100),
  ('bathala-streak-250', 'bathala_streak', 250),
  ('bathala-streak-500', 'bathala_streak', 500),
  ('bathala-streak-1000', 'bathala_streak', 1000),
  ('hard-no-hints', 'hard_no_hints', 1),
  ('bathala-no-hints', 'bathala_no_hints', 1),
  ('difficulty-tour', 'difficulty_tour', 4)
) rule(key, metric, threshold);

create function private.sudoku_events(p_user uuid)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  with solved as (
    select u.mode, u.date, u."completedAt" as at, u."solvedLive" as live,
      -- The first solve at each difficulty counts toward Difficulty Tour.
      row_number() over (partition by u.mode order by u."completedAt", u.date) = 1 as first_in_mode
    from public."sudoku-user-rounds" u
    where u."userId" = p_user and u."completedAt" is not null
  )
  select m.metric, s.date - date '2000-01-01', 1, s.mode, s.date, s.at
  from solved s
  cross join lateral (values
    ('volume', true),
    ('streak', s.live),
    ('bathala_streak', s.live and s.mode = 'bathala'),
    ('difficulty_tour', s.first_in_mode)
  ) m(metric, counts)
  where m.counts;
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
  end if;
end;
$$;

-- Saves a grid the server has already checked. The first solve is kept, so a
-- retry or a second device can't change it. Returns { status, round, unlocked }
-- like the other saves.
create function public.save_sudoku_round(
  p_user uuid, p_date date, p_mode text, p_round_id integer, p_grid text,
  p_started_at timestamptz, p_move_count integer, p_hint_count integer,
  p_mistake_count integer, p_save_ref uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_round public."sudoku-user-rounds";
  v_unlocked jsonb;
begin
  perform private.lock_player(p_user);

  if p_date > v_today or p_grid !~ '^[1-9]{81}$' then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public."sudoku-user-rounds" as u
    ("userId", date, mode, "roundId", "startedAt", "completedAt", "updatedAt",
     "moveCount", "hintCount", "mistakeCount", cells, "solvedLive")
  values (
    p_user, p_date, p_mode, p_round_id, least(p_started_at, now()), now(), now(),
    p_move_count, p_hint_count, p_mistake_count,
    -- Each cell is its number followed by its notes, which are empty now.
    regexp_replace(p_grid, '(.)', '\1000', 'g'), p_date = v_today
  )
  on conflict ("userId", date, mode) do update set
    "completedAt" = excluded."completedAt",
    "updatedAt" = excluded."updatedAt",
    "moveCount" = excluded."moveCount",
    "hintCount" = greatest(u."hintCount", excluded."hintCount"),
    "mistakeCount" = excluded."mistakeCount",
    cells = excluded.cells,
    "solvedLive" = excluded."solvedLive"
  where u."completedAt" is null;

  select * into v_round
  from public."sudoku-user-rounds" u
  where u."userId" = p_user and u.date = p_date and u.mode = p_mode;

  select coalesce(jsonb_agg(jsonb_build_object('scope', a.scope_key, 'key', a.achievement_key)), '[]')
  into v_unlocked
  from private.evaluate_achievements(p_user, array['sudoku', 'hub'], p_save_ref) a;

  return jsonb_build_object('status', 'saved', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
end;
$$;

revoke all on function public.save_sudoku_round(uuid, date, text, integer, text, timestamptz, integer, integer, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.save_sudoku_round(uuid, date, text, integer, text, timestamptz, integer, integer, integer, uuid)
  to service_role;
revoke all on function private.sudoku_events(uuid) from public, anon, authenticated;
