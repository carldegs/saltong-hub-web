-- Saved rounds and stats belong to one player. Each player can read and write
-- their own. Leaderboards read other members' results through the two
-- functions below, which check that the caller can see the group first.

drop policy if exists "Enable insert for authenticated users only"
  on public."saltong-user-rounds";
create policy "Users can insert their own saltong_user_rounds"
  on public."saltong-user-rounds"
  for insert to authenticated
  with check ((select auth.uid()) = "userId");

drop policy if exists "Enable insert for authenticated users only"
  on public."saltong-hex-user-rounds";
create policy "Users can insert their own saltong_hex_user_rounds"
  on public."saltong-hex-user-rounds"
  for insert to authenticated
  with check ((select auth.uid()) = "userId");

alter policy "Enable users to view their own data only"
  on public."saltong-user-rounds"
  using ((select auth.uid()) = "userId");
alter policy "Enable users to view their own data only"
  on public."saltong-hex-user-rounds"
  using ((select auth.uid()) = "userId");

alter table public."sudoku-user-rounds" enable row level security;
alter table public."mathinik-user-rounds" enable row level security;
alter table public."user-game-stats" enable row level security;

create policy "Users can view their own sudoku rounds"
  on public."sudoku-user-rounds"
  for select to authenticated
  using ((select auth.uid()) = "userId");
create policy "Users can view their own mathinik rounds"
  on public."mathinik-user-rounds"
  for select to authenticated
  using ((select auth.uid()) = "userId");
create policy "Users can view their own game stats"
  on public."user-game-stats"
  for select to authenticated
  using ((select auth.uid()) = "userId");

-- The app only ever needs these. Row level security does not cover TRUNCATE.
revoke all on
  public."saltong-user-rounds",
  public."saltong-hex-user-rounds",
  public."saltong-user-stats",
  public."sudoku-user-rounds",
  public."mathinik-user-rounds",
  public."user-game-stats"
from anon;
revoke truncate, references, trigger, delete on
  public."saltong-user-rounds",
  public."saltong-hex-user-rounds",
  public."saltong-user-stats"
from authenticated;
revoke all on
  public."sudoku-user-rounds",
  public."mathinik-user-rounds",
  public."user-game-stats"
from authenticated;
grant select on
  public."sudoku-user-rounds",
  public."mathinik-user-rounds",
  public."user-game-stats"
to authenticated;

-- Who may see a group's leaderboard: its members, any signed-in player when the
-- group is public, and the server.
create or replace function public.can_view_group_results(p_group uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select (select auth.role()) = 'service_role'
    or (
      (select auth.uid()) is not null
      and (
        public.is_group_member((select auth.uid()), p_group)
        or exists (
          select 1 from public.groups g
          where g.id = p_group and g."isPublic" = true
        )
      )
    );
$$;
revoke all on function public.can_view_group_results(uuid) from public, anon;
grant execute on function public.can_view_group_results(uuid)
  to authenticated, service_role;

create or replace function public.get_group_members_hex_rounds(p_group uuid, p_date text)
returns table("userId" uuid, "role" text, "username" text, "displayName" text, "avatarUrl" text, "startedAt" timestamptz, "liveScore" integer, "vaultScore" integer, "isTopRank" boolean)
language sql stable security definer
set search_path = ''
as $$
  select
    gm."userId",
    gm.role,
    pf.username,
    pf."display_name",
    pf."avatar_url",
    sur."startedAt",
    sur."liveScore",
    sur."vaultScore",
    sur."isTopRank"
  from public."group_members" gm
  left join public."saltong-hex-user-rounds" sur
    on sur."userId" = gm."userId"
   and sur."date" = p_date
  left join public.profiles pf
    on pf.id = gm."userId"
  where gm."groupId" = p_group
    and (select public.can_view_group_results(p_group))
  order by sur."liveScore" desc nulls last, sur."vaultScore" desc nulls last;
$$;

create or replace function public.get_group_members_rounds(p_group uuid, p_date text, p_mode text)
returns table("userId" uuid, "role" text, "username" text, "displayName" text, "avatarUrl" text, "startedAt" timestamptz, "endedAt" timestamptz, "solvedTurn" integer)
language sql stable security definer
set search_path = ''
as $$
  select
    gm."userId",
    gm.role,
    pf.username,
    pf."display_name",
    pf."avatar_url",
    sur."startedAt",
    sur."endedAt",
    sur."solvedTurn"
  from public."group_members" gm
  left join public."saltong-user-rounds" sur
    on sur."userId" = gm."userId"
   and sur."mode" = p_mode
   and sur."date" = p_date
  left join public.profiles pf
    on pf.id = gm."userId"
  where gm."groupId" = p_group
    and (select public.can_view_group_results(p_group))
  order by sur."solvedTurn" asc nulls last, sur."endedAt" desc nulls last;
$$;
