-- Saves one Hex word, or reveals the answers, for a player. The server calls
-- this after working out who the player is. Words are added to what's already
-- saved, so quick saves and two devices can't overwrite each other.
--
-- Returns { status, round, unlocked }, where status is:
--   saved     the word or the reveal is saved, or already was
--   conflict  the answers were revealed earlier, so the word doesn't count
--   invalid   the word isn't in this round, or the round isn't out yet

-- The round being played at a given time. A new one comes out every Tuesday and
-- Friday at midnight in the Philippines. Matches getHexDateInPh in
-- src/utils/time.ts.
create function private.hex_live_date(p_at timestamptz)
returns date
language sql immutable
set search_path = ''
as $$
  select d - (array[2, 3, 0, 1, 2, 0, 1])[extract(dow from d)::integer + 1]
  from (select (p_at at time zone 'Asia/Manila')::date) today(d);
$$;

create function public.save_hex_round(
  p_user uuid, p_date text, p_word text, p_reveal boolean, p_save_ref uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_today text := (now() at time zone 'Asia/Manila')::date::text;
  v_live boolean := p_date = private.hex_live_date(now())::text;
  v_word text := lower(p_word);
  v_puzzle public."saltong-hex-rounds";
  v_round public."saltong-hex-user-rounds";
  v_before record;
  v_after record;
  v_points integer;
  v_unlocked jsonb;
begin
  perform private.lock_player(p_user);

  select * into v_puzzle
  from public."saltong-hex-rounds" r where r.date = p_date and r.date <= v_today;

  if v_puzzle.date is null
    or (v_word is null and not coalesce(p_reveal, false))
    or not coalesce(v_word = any (string_to_array(lower(v_puzzle.words), ',')), v_word is null)
  then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public."saltong-hex-user-rounds"
    ("userId", date, "guessedWords", "startedAt", "updatedAt", "isRevealed", "isTopRank")
  values (p_user, p_date, '', now(), now(), false, false)
  on conflict ("userId", date) do nothing;

  select * into v_round
  from public."saltong-hex-user-rounds" u where u."userId" = p_user and u.date = p_date;

  if v_word is not null
    and not v_word = any (string_to_array(lower(coalesce(v_round."guessedWords", '')), ','))
  then
    if v_round."isRevealed" then
      return jsonb_build_object('status', 'conflict', 'round', to_jsonb(v_round), 'unlocked', '[]'::jsonb);
    end if;

    select * into v_before from private.hex_results(p_user, p_date);
    v_points := private.hex_word_score(v_word, v_puzzle."rootWord");

    update public."saltong-hex-user-rounds" u set
      "guessedWords" = concat_ws(',', nullif(u."guessedWords", ''), v_word),
      "liveScore" = case when v_live then coalesce(u."liveScore", 0) + v_points else u."liveScore" end,
      "vaultScore" = case when v_live then u."vaultScore" else coalesce(u."vaultScore", 0) + v_points end,
      -- Keep what earlier words prove, since a Vault word would hide it.
      "livePangramTimes" = v_before.live_pangram_times
        || case when v_live and private.is_hex_pangram(v_word, v_puzzle."rootWord")
          then array[now()] else '{}'::timestamptz[] end,
      "updatedAt" = now()
    where u."userId" = p_user and u.date = p_date;

    select * into v_after from private.hex_results(p_user, p_date);

    -- Save each time only when this word is the one that got there.
    update public."saltong-hex-user-rounds" u set
      "magalingAt" = case when v_after.magaling and not v_before.magaling then now() else u."magalingAt" end,
      "magalingLiveAt" = case when v_after.magaling_live and not v_before.magaling_live then now() else u."magalingLiveAt" end,
      "bathalaLiveAt" = case when v_after.bathala_live and not v_before.bathala_live then now() else u."bathalaLiveAt" end,
      "isTopRank" = v_after.bathala,
      "isTopRankWhileLive" = case when v_live then v_after.bathala else u."isTopRankWhileLive" end
    where u."userId" = p_user and u.date = p_date
    returning * into v_round;

    if (v_after.magaling and not v_before.magaling)
      or (v_after.magaling_live and not v_before.magaling_live)
      or (v_after.bathala_live and not v_before.bathala_live)
      or cardinality(v_after.live_pangram_times) > cardinality(v_before.live_pangram_times)
    then
      perform private.evaluate_achievements(p_user, array['hex', 'hub'], p_save_ref);
    end if;
  end if;

  if p_reveal and not coalesce(v_round."isRevealed", false) then
    update public."saltong-hex-user-rounds" u set "isRevealed" = true, "updatedAt" = now()
    where u."userId" = p_user and u.date = p_date
    returning * into v_round;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('scope', a.scope_key, 'key', a.achievement_key)), '[]')
  into v_unlocked
  from public.user_achievements a
  where a.user_id = p_user and a.save_ref = p_save_ref;

  return jsonb_build_object('status', 'saved', 'round', to_jsonb(v_round), 'unlocked', v_unlocked);
end;
$$;

revoke all on function public.save_hex_round(uuid, text, text, boolean, uuid)
  from public, anon, authenticated;
grant execute on function public.save_hex_round(uuid, text, text, boolean, uuid)
  to service_role;
revoke all on function private.hex_live_date(timestamptz) from public, anon, authenticated;
