begin;
create extension if not exists pgtap with schema extensions;
select plan(39);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000041', 'hex-save@example.test'),
  ('a0000000-0000-4000-8000-000000000042', 'hex-old@example.test');

-- src/utils/hex-time.test.ts checks the same dates.
select is(private.hex_live_date(at::timestamptz), live::date, at || ' plays the round of ' || live)
from (values
  ('2027-01-03 12:00+08', '2027-01-01'), ('2027-01-04 23:59:59+08', '2027-01-01'),
  ('2027-01-05 00:00+08', '2027-01-05'), ('2027-01-06 12:00+08', '2027-01-05'),
  ('2027-01-07 23:59:59+08', '2027-01-05'), ('2027-01-08 00:00+08', '2027-01-08'),
  ('2027-01-09 12:00+08', '2027-01-08')
) v(at, live);

-- Replace the live round and the two before it with one worth 100.
create temp table d as select r.date, row_number() over (order by r.date desc)::int as back
  from public."saltong-hex-rounds" r where r.date <= private.hex_live_date(now())::text order by r.date desc limit 3;
grant select on d to service_role;
update public."saltong-hex-rounds" r set "rootWord" = 'dalawin', "centerLetter" = 'a', "maxScore" = 100,
  words = 'dalawin,daliwan,wala,lana,' || repeat('a', 72) from d where d.date = r.date;

create function pg_temp.save(p_word text, p_back int default 1, p_ref int default 1, p_reveal boolean default false, p_user int default 1)
returns jsonb language sql as $$
  select public.save_hex_round(('a0000000-0000-4000-8000-00000000004' || p_user)::uuid, d.date, p_word, p_reveal,
    ('00000000-0000-4000-8000-0000000001' || lpad(p_ref::text, 2, '0'))::uuid) from d where back = p_back;
$$;
create function pg_temp.round(p_user int default 1, p_back int default 1) returns public."saltong-hex-user-rounds" language sql as $$
  select u from public."saltong-hex-user-rounds" u join d on d.date = u.date
  where back = p_back and "userId" = ('a0000000-0000-4000-8000-00000000004' || p_user)::uuid;
$$;
select set_config('request.jwt.claims', '{"role":"service_role"}', true); set local role service_role;

select is(pg_temp.save('wala') ->> 'status', 'saved', 'saves the first word');
select is((pg_temp.round())."liveScore", 1::numeric, 'scores it with live points');
select is((pg_temp.save('wala') -> 'round' ->> 'liveScore')::int, 1, 'a repeat does not score again');
select is(pg_temp.save('WALA') -> 'round' ->> 'guessedWords', 'wala', 'capital letters are the same word');
select is(pg_temp.save('zzzz') ->> 'status', 'invalid', 'a word outside the round is rejected');
select is(pg_temp.save('') ->> 'status', 'invalid', 'an empty word is rejected');
select is(pg_temp.save(null) ->> 'status', 'invalid', 'a save with nothing in it is rejected');
select is(pg_temp.save('dalawin', p_ref => 2) -> 'unlocked',
  '[{"key": "pangrams-1", "scope": "hex"}, {"key": "volume-1", "scope": "hex"}]', 'one word can earn two badges');
select is(pg_temp.save('dalawin', p_ref => 2) -> 'unlocked',
  '[{"key": "pangrams-1", "scope": "hex"}, {"key": "volume-1", "scope": "hex"}]', 'a retry returns the same badges');
select is(pg_temp.save('dalawin', p_ref => 3) -> 'unlocked', '[]', 'a new save of the same word announces nothing');
select ok((pg_temp.round())."magalingAt" is not null and (pg_temp.round())."magalingLiveAt" is not null, 'saves when it reached Magaling');
select is((pg_temp.round())."bathalaLiveAt", null, 'not at Bathala yet');
select is((pg_temp.round())."isTopRank", false, 'not the top rank yet');
select is(pg_temp.save(repeat('a', 72), p_ref => 4) -> 'unlocked', '[]', '87 points is not Bathala');
select is(pg_temp.save('daliwan', p_ref => 5) -> 'unlocked', '[{"key": "bathala-1", "scope": "hex"}]', 'the word that reaches Bathala earns it');
select is((pg_temp.round())."isTopRankWhileLive", true, 'marks the top rank as live');
select is(cardinality((pg_temp.round())."livePangramTimes"), 2, 'saves a time for each live pangram');

-- Revealing
select is(pg_temp.save(null, p_ref => 6, p_reveal => true) -> 'round' ->> 'isRevealed', 'true', 'reveals the answers');
select is(pg_temp.save(null, p_ref => 6, p_reveal => true) ->> 'status', 'saved', 'revealing twice is fine');
select is(pg_temp.save('lana', p_ref => 7) ->> 'status', 'conflict', 'no new words after the reveal');
select is((pg_temp.round())."guessedWords", 'wala,dalawin,' || repeat('a', 72) || ',daliwan', 'the saved words stay');
select is(pg_temp.save('wala', p_ref => 7) ->> 'status', 'saved', 'a late retry of a saved word is fine');

-- Vault
select is(pg_temp.save('dalawin', 2, 8) -> 'round' ->> 'vaultScore', '14', 'an older round scores Vault points');
select is(pg_temp.save('wala', 2, 9) -> 'unlocked', '[]', 'Magaling in the Vault does not repeat First Magaling');
select ok((pg_temp.round(1, 2))."magalingAt" is not null and (pg_temp.round(1, 2))."magalingLiveAt" is null, 'Vault points only count toward the total');
select is(cardinality((pg_temp.round(1, 2))."livePangramTimes"), 0, 'a Vault pangram is not live');

-- A round started live before these saves, then finished in the Vault
reset role;
insert into public."saltong-hex-user-rounds" ("userId", date, "guessedWords", "liveScore", "startedAt", "updatedAt")
  select 'a0000000-0000-4000-8000-000000000042', date, 'dalawin,wala', 15, '2026-01-01', '2026-01-01' from d where back = 3;
set local role service_role;
select is(pg_temp.save('daliwan', 3, 10, p_user => 2) -> 'unlocked',
  '[]', 'a Vault word does not announce what an older save already proved');
select is((pg_temp.round(2, 3))."livePangramTimes", array[null::timestamptz], 'the older live pangram is kept');
select is((pg_temp.round(2, 3))."magalingAt", null, 'an unknown time stays unknown');
select is((pg_temp.round(2, 3))."startedAt", '2026-01-01'::timestamptz, 'the start time stays');

select is(public.save_hex_round('a0000000-0000-4000-8000-000000000041',
  (select min(date) from public."saltong-hex-rounds" where date > (now() at time zone 'Asia/Manila')::date::text),
  null, true, gen_random_uuid()) ->> 'status', 'invalid', 'a future round cannot be revealed');

reset role; set local role authenticated;
select throws_ok($$select public.save_hex_round('a0000000-0000-4000-8000-000000000041', '2027-01-01', 'wala', false, gen_random_uuid())$$, '42501', null, 'a browser cannot call it directly');
reset role;
select * from finish();
rollback;
