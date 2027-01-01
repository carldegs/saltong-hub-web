-- Made-up players and puzzles for local development. Loaded by
-- `supabase db reset`. Every email ends in example.test, and the shared
-- password only works on a local database.
--
--   bago@example.test    a new player with no rounds
--   suki@example.test    a regular player
--   alamat@example.test  a player who has earned nearly everything
--   Password for all three: Saltong-local1!

create temp table seed_day as
  select (now() at time zone 'Asia/Manila')::date as today;

-- Puzzles ---------------------------------------------------------------------

insert into public."saltong-rounds" (mode, date, word, "roundId", "createdAt")
select m.mode, d::date::text, m.words[1 + (d::date - m.start) % array_length(m.words, 1)],
  d::date - m.start + 1, now()
from (values
  ('classic', date '2022-01-14', array['bahay','gulay','dagat','lakad','tubig','lamok','bulak','sabaw']),
  ('mini', date '2022-01-16', array['bata','isda','buto','ulan','dila','mata','lima','puso']),
  ('max',  date '2022-01-16', array['pagkain','halaman','tahanan','salamin','larawan'])
) m(mode, start, words),
seed_day, generate_series(today - 1100, today + 14, interval '1 day') d;

insert into public."saltong-hex-rounds"
  (date, "rootWord", "centerLetter", "roundId", "numPangrams", "numWords", "maxScore", words, "wordId", "createdAt")
select r.date::text, h.root, h.center, r.round_id, h.pangrams, h.num_words, h.max_score, h.words, h.word_id, now()
from (
  select d::date as date, row_number() over (order by d) as round_id
  from seed_day, generate_series(date '2022-01-21', today + 14, interval '1 day') d
  where extract(isodow from d) in (2, 5)
) r
join (values
  (0, 'perahin', 'e', 172433, 11, 37, 337, 'arena,enerhia,epipania,erehe,hane,hepe,ipapareha,ipareha,ipinapareha,ipinareha,nene,nirepara,nireperihan,nirerepara,pahe,pare,pareha,pena,penahan,pepenahan,peperahan,peperahin,pera,perahan,perahin,pinenahan,pinepenahan,pinepera,pineperahan,pinera,pinerahan,reparahin,reperi,reperihan,repinaria,rereparahin,rereperihan'),
  (1, 'liksyon', 'y', 17067264, 9, 31, 260, 'iliksyon,ililiksyon,iniksiyon,iniksyon,iniliksyon,inkisisyon,inyo,iyok,iyon,kikiyo,kiyosko,konsilyo,liksiyon,liksyon,liliksyon,linolyo,lisyon,liyon,losyon,niliksyon,nililiksyon,ninyo,niyon,okoy,osyoso,silyon,sinsilyo,sisiyo,sososyo,sosyo,yoyo'),
  (2, 'drowing', 'g', 4350280, 8, 36, 284, 'digri,dinding,dingding,dinggin,dingig,dinidinig,dinig,dininig,dinirinig,dinodrowing,diringgin,dodrowingin,drinowing,drowing,drowingin,ginoo,giri,giring,gong,idodrowing,idrinowing,idrowing,igig,indigo,iniring,inog,iring,iringin,irog,ngingiwi,nginig,ngiwi,nigo,ningning,ninong,wigwig')
) h(idx, root, center, word_id, pangrams, num_words, max_score, words) on h.idx = r.round_id % 3;

-- Players ---------------------------------------------------------------------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select '00000000-0000-0000-0000-000000000000', p.id::uuid, 'authenticated', 'authenticated', p.email,
  extensions.crypt('Saltong-local1!', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('b0000000-0000-4000-8000-000000000001', 'bago@example.test'),
  ('b0000000-0000-4000-8000-000000000002', 'suki@example.test'),
  ('b0000000-0000-4000-8000-000000000003', 'alamat@example.test')
) p(id, email);

insert into auth.identities (id, provider_id, user_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id::text, id, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now()
from auth.users where email like '%@example.test';

insert into public.profiles (id, username, display_name) values
  ('b0000000-0000-4000-8000-000000000001', 'bago', 'Bago'),
  ('b0000000-0000-4000-8000-000000000002', 'suki', 'Suki'),
  ('b0000000-0000-4000-8000-000000000003', 'alamat', 'Alamat');

insert into public.groups (id, name, "createdBy", "inviteCode")
values ('b0000000-0000-4000-8000-0000000000aa', 'Global Leaderboards', 'b0000000-0000-4000-8000-000000000003', 'UM4HRTQ4');
insert into public.group_members ("groupId", "userId", role) values
  ('b0000000-0000-4000-8000-0000000000aa', 'b0000000-0000-4000-8000-000000000001', 'member'),
  ('b0000000-0000-4000-8000-0000000000aa', 'b0000000-0000-4000-8000-000000000002', 'member');

-- Word game wins --------------------------------------------------------------
-- Suki has 137 Classic wins with a 41-day streak through today, 41 Mini wins,
-- and 10 Max wins that stop yesterday. Alamat has won all three every day.

create temp table seed_wins as
select 'b0000000-0000-4000-8000-000000000002'::uuid as user_id, w.mode, d::date as date,
  (today - d::date) as age, w.max_tries
from seed_day, (values ('classic', 0, 6), ('mini', 0, 5), ('max', 1, 8)) w(mode, newest, max_tries),
  generate_series(today - 400, today, interval '1 day') d
where today - d::date >= w.newest and case w.mode
  when 'classic' then today - d::date <= 40 or today - d::date between 50 and 145
  when 'mini' then today - d::date <= 11 or today - d::date between 20 and 48
  else today - d::date between 1 and 10 end
union all
select 'b0000000-0000-4000-8000-000000000003', w.mode, d::date, today - d::date, w.max_tries
from seed_day, (values ('classic', 6), ('mini', 5), ('max', 8)) w(mode, max_tries),
  generate_series(today - 1049, today, interval '1 day') d;

insert into public."saltong-user-rounds"
  ("userId", "startedAt", "endedAt", "updatedAt", answer, date, mode, grid, "isCorrect", "solvedLive", "solvedTurn")
select t.user_id, t.ended - interval '3 minutes', t.ended, t.ended, r.word, r.date, r.mode,
  coalesce((
    select string_agg(other.word, '' order by n)
    from generate_series(1, t.turn - 1) n
    join lateral (
      select distinct word from public."saltong-rounds" x
      where x.mode = t.mode and x.word <> r.word order by word offset (n - 1) % 4 limit 1
    ) other on true
  ), '') || r.word, true, true, t.turn
from (
  select s.*,
    (s.date + time '09:00') at time zone 'Asia/Manila' + (s.age % 7) * interval '5 minutes' as ended,
    case
      when s.user_id = 'b0000000-0000-4000-8000-000000000003' and s.age % 9 = 4 then 1
      when s.age % 17 = 3 then s.max_tries
      when s.age % 5 = 0 then 3
      else 4
    end as turn
  from seed_wins s
) t
join public."saltong-rounds" r on r.mode = t.mode and r.date = t.date::text;

insert into public."saltong-user-stats"
  ("userId", mode, "totalWins", "totalLosses", "currentWinStreak", "longestWinStreak", "winTurns", "lastGameDate", "lastRoundId")
select u."userId", u.mode, count(*), 0,
  case when u."userId"::text like '%3' then count(*) when u.mode = 'classic' then 41 when u.mode = 'mini' then 12 else 10 end,
  case when u."userId"::text like '%3' then count(*) when u.mode = 'classic' then 96 when u.mode = 'mini' then 29 else 10 end,
  (select array_agg(to_json((select count(*) from public."saltong-user-rounds" x
      where x."userId" = u."userId" and x.mode = u.mode and x."solvedTurn" = n)) order by n)
    from generate_series(1, case u.mode when 'classic' then 6 when 'mini' then 5 else 8 end) n),
  max(u.date)::timestamptz, max(r."roundId")
from public."saltong-user-rounds" u
join public."saltong-rounds" r on r.mode = u.mode and r.date = u.date
group by u."userId", u.mode;

-- Hex -------------------------------------------------------------------------
-- Suki reached Magaling in the last 22 rounds before this one. Alamat has every
-- word in the last 300 rounds.

insert into public."saltong-hex-user-rounds"
  ("userId", date, "guessedWords", "liveScore", "vaultScore", "startedAt", "updatedAt", "isTopRank", "isTopRankWhileLive", "isRevealed")
select p.user_id, r.date, g.words, g.score, null,
  (r.date::date + time '10:00') at time zone 'Asia/Manila',
  (r.date::date + time '11:00') at time zone 'Asia/Manila',
  g.score >= floor(0.9 * r."maxScore"), g.score >= floor(0.9 * r."maxScore"), false
from (
  select x.*, row_number() over (order by x."roundId" desc) as nth
  from public."saltong-hex-rounds" x, seed_day where x.date <= today::text
) r
join (values
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 23, 14),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 1, 300, 99)
) p(user_id, first_nth, last_nth, take) on r.nth between p.first_nth and p.last_nth
cross join lateral (
  select string_agg(w, ',' order by n) as words,
    sum((case when length(w) = 4 then 1 else length(w) end)
      + (case when (select count(distinct c) from regexp_split_to_table(w, '') c) = 7 then 7 else 0 end)) as score
  from unnest(string_to_array(r.words, ',')) with ordinality t(w, n)
  where n <= p.take
) g;

-- Sudoku and Mathinik ---------------------------------------------------------
-- Both games started on 2026-08-22.

insert into public."sudoku-user-rounds"
  ("userId", date, mode, "roundId", "startedAt", "completedAt", "solvedLive", "hintCount")
select p.user_id, d::date, m.mode, d::date - date '2026-08-22' + 1,
  (d::date + time '12:00') at time zone 'Asia/Manila', (d::date + time '12:20') at time zone 'Asia/Manila', true, 0
from seed_day,
  (values ('b0000000-0000-4000-8000-000000000002'::uuid, 9), ('b0000000-0000-4000-8000-000000000003'::uuid, 1100)) p(user_id, days),
  (values ('easy'), ('medium'), ('hard'), ('bathala')) m(mode),
  generate_series(greatest(today - p.days, date '2026-08-22'), today, interval '1 day') d
where p.days > 1000 or (m.mode in ('easy', 'medium') and today - d::date in (3, 5, 9));

insert into public."mathinik-user-rounds"
  ("userId", date, "roundId", "startedAt", "completedAt", "solvedLive")
select p.user_id, d::date, d::date - date '2026-08-22' + 1,
  (d::date + time '12:30') at time zone 'Asia/Manila', (d::date + time '12:40') at time zone 'Asia/Manila', true
from seed_day,
  (values ('b0000000-0000-4000-8000-000000000002'::uuid, 9), ('b0000000-0000-4000-8000-000000000003'::uuid, 1100)) p(user_id, days),
  generate_series(greatest(today - p.days, date '2026-08-22'), today, interval '1 day') d
where p.days > 1000 or today - d::date in (2, 4, 8);

drop table seed_wins;
drop table seed_day;
