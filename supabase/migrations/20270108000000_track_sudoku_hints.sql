-- Tracks hints on today's Hard and Bathala rounds, for the two no-hints badges.
-- Tracking starts on an untouched board, so it covers the whole attempt.

alter table public."sudoku-user-rounds"
  add column "hintTrackingAt" timestamptz,
  add column "firstHintAt" timestamptz;
comment on column public."sudoku-user-rounds"."hintTrackingAt" is
  'When tracking started. Empty when the board already had moves, so hints may be missing.';
comment on column public."sudoku-user-rounds"."firstHintAt" is
  'Saved before the first hint is shown, and kept if the player clears the board.';

create function public.start_sudoku_round(
  p_user uuid, p_date date, p_mode text, p_round_id integer
)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if p_date <> (now() at time zone 'Asia/Manila')::date then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public."sudoku-user-rounds" ("userId", date, mode, "roundId", "hintTrackingAt")
  values (p_user, p_date, p_mode, p_round_id, now())
  on conflict ("userId", date, mode) do nothing;

  return jsonb_build_object('status', 'saved');
end;
$$;

create function public.record_sudoku_hint(
  p_user uuid, p_date date, p_mode text, p_round_id integer
)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if p_date > (now() at time zone 'Asia/Manila')::date then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public."sudoku-user-rounds" as u ("userId", date, mode, "roundId", "firstHintAt", "hintCount")
  values (p_user, p_date, p_mode, p_round_id, now(), 1)
  on conflict ("userId", date, mode) do update set
    "firstHintAt" = coalesce(u."firstHintAt", now()),
    "hintCount" = greatest(u."hintCount", 1),
    "updatedAt" = now()
  where u."completedAt" is null;

  return jsonb_build_object('status', 'saved');
end;
$$;

create or replace function private.sudoku_events(p_user uuid)
returns table (
  metric text, seq integer, amount integer, mode text, puzzle_date date, at timestamptz
)
language sql stable
set search_path = ''
as $$
  with solved as (
    select u.mode, u.date, u."completedAt" as at, u."solvedLive" as live,
      u."hintTrackingAt" is not null and u."firstHintAt" is null and u."hintCount" = 0 as no_hints,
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
    ('hard_no_hints', s.live and s.mode = 'hard' and s.no_hints),
    ('bathala_no_hints', s.live and s.mode = 'bathala' and s.no_hints),
    ('difficulty_tour', s.first_in_mode)
  ) m(metric, counts)
  where m.counts;
$$;

revoke all on function public.start_sudoku_round(uuid, date, text, integer),
  public.record_sudoku_hint(uuid, date, text, integer) from public, anon, authenticated;
grant execute on function public.start_sudoku_round(uuid, date, text, integer),
  public.record_sudoku_hint(uuid, date, text, integer) to service_role;
