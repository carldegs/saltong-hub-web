-- Saves a word game round for a player. The server calls this after working out
-- who the player is. It checks the guesses against the puzzle, decides whether
-- the win was live, and awards badges in the same transaction.
--
-- Returns { status, round, unlocked }, where status is:
--   saved     the round now holds these guesses, or already did
--   conflict  a different round is already saved, and is returned unchanged
--   invalid   the guesses can't belong to this puzzle
create function public.save_saltong_round(
  p_user uuid, p_mode text, p_date text, p_grid text, p_save_ref uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_today text := (now() at time zone 'Asia/Manila')::date::text;
  v_grid text := lower(p_grid);
  v_word text;
  v_length integer;
  v_turns integer;
  v_max_turns integer;
  v_won boolean;
  v_round public."saltong-user-rounds";
  v_unlocked jsonb := '[]';
begin
  perform private.lock_player(p_user);

  select lower(r.word) into v_word
  from public."saltong-rounds" r
  where r.mode = p_mode and r.date = p_date and r.date <= v_today;

  v_length := length(v_word);
  v_max_turns := case p_mode when 'classic' then 6 when 'mini' then 5 when 'max' then 8 end;

  if v_word is null
    or v_max_turns is null
    or v_grid !~ '^[a-z]+$'
    or length(v_grid) % v_length <> 0
    or length(v_grid) / v_length > v_max_turns
  then
    return jsonb_build_object('status', 'invalid');
  end if;

  v_turns := length(v_grid) / v_length;
  v_won := right(v_grid, v_length) = v_word;

  -- Nobody can keep guessing after finding the answer.
  if exists (
    select 1 from generate_series(0, v_turns - 2) n
    where substr(v_grid, n * v_length + 1, v_length) = v_word
  ) then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into v_round
  from public."saltong-user-rounds" u
  where u."userId" = p_user and u.mode = p_mode and u.date = p_date;

  if v_round."userId" is not null
    and (v_round."endedAt" is not null or starts_with(lower(coalesce(v_round.grid, '')), v_grid))
  then
    -- Either a repeat of something already saved, or an earlier save arriving late.
    if not starts_with(lower(coalesce(v_round.grid, '')), v_grid) then
      return jsonb_build_object('status', 'conflict', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
    end if;
  elsif not starts_with(v_grid, lower(coalesce(v_round.grid, ''))) then
    return jsonb_build_object('status', 'conflict', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
  else
    insert into public."saltong-user-rounds" as u
      ("userId", mode, date, grid, "startedAt", "updatedAt", "endedAt", answer, "isCorrect", "solvedLive", "solvedTurn")
    values (
      p_user, p_mode, p_date, v_grid, now(), now(),
      case when v_won or v_turns = v_max_turns then now() end,
      case when v_won or v_turns = v_max_turns then v_word else '' end,
      v_won,
      v_won and p_date = v_today,
      case when v_won then v_turns end
    )
    on conflict ("userId", date, mode) do update set
      grid = excluded.grid,
      "updatedAt" = excluded."updatedAt",
      "endedAt" = excluded."endedAt",
      answer = excluded.answer,
      "isCorrect" = excluded."isCorrect",
      "solvedLive" = excluded."solvedLive",
      "solvedTurn" = excluded."solvedTurn"
    returning * into v_round;
  end if;

  if v_round."isCorrect" then
    select coalesce(jsonb_agg(jsonb_build_object('scope', a.scope_key, 'key', a.achievement_key)), '[]')
    into v_unlocked
    from private.evaluate_achievements(p_user, array[p_mode, 'hub'], p_save_ref) a;
  end if;

  return jsonb_build_object('status', 'saved', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
end;
$$;

revoke all on function public.save_saltong_round(uuid, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.save_saltong_round(uuid, text, text, text, uuid)
  to service_role;
grant usage on schema private to service_role;
grant execute on all functions in schema private to service_role;
alter default privileges in schema private grant execute on functions to service_role;
