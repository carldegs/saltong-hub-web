import { notFound } from "next/navigation";
import { AchievementsShell } from "@/features/achievements/components/achievements-shell";
import { AchievementsLoadError } from "@/features/achievements/components/load-error";
import { createBadgeLookup } from "@/features/achievements/progress";
import { getAchievementsOwner } from "@/features/achievements/queries/get-achievements-owner";
import { getPlayerAchievements } from "@/features/achievements/queries/get-player-achievements";
import { getPlayerWordStats } from "@/features/profiles/queries/get-profile-stats";
import { arePublicProfilesEnabled } from "@/lib/feature-switches";
import { AchievementsPanel } from "./achievements-panel";
import { getGameStats } from "./game-stats";
import { GamesPanel } from "./games-panel";
import { ProfileBanner } from "./profile-banner";

/** The profile with badges. Shown once achievements are on. */
export async function PlayerProfile({
  usernameOrId,
}: {
  usernameOrId: string;
}) {
  const owner = await getAchievementsOwner(usernameOrId);
  if (!owner) return notFound();

  const [achievements, { data: wordStats }] = await Promise.all([
    getPlayerAchievements(owner.id),
    getPlayerWordStats(owner.id),
  ]);
  const lookup = achievements && createBadgeLookup(achievements);
  const { username } = owner;

  return (
    <AchievementsShell>
      <ProfileBanner
        displayName={owner.display_name ?? username}
        username={username}
        avatarUrl={owner.avatar_url}
        lookup={lookup}
        isOwner={owner.isOwner}
        isPublic={
          (await arePublicProfilesEnabled()) && owner.visibility === "public"
        }
      />
      <div className="mx-auto grid max-w-272 items-start gap-4 px-4 pt-4 pb-10 @3xl/main:grid-cols-[minmax(0,1fr)_340px] @3xl/main:gap-6 @3xl/main:px-6 @3xl/main:pt-8 @3xl/main:pb-14 @5xl/main:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 @3xl/main:order-2">
          {lookup ? (
            <AchievementsPanel lookup={lookup} username={username} />
          ) : (
            <AchievementsLoadError retryHref={`/u/${username}`} />
          )}
        </div>
        <GamesPanel games={getGameStats(wordStats ?? [], lookup)} />
      </div>
    </AchievementsShell>
  );
}
