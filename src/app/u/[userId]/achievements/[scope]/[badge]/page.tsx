import { XIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AchievementBadge } from "@/features/achievements/badge/achievement-badge";
import { getAchievement } from "@/features/achievements/catalog";
import { AchievementsShell } from "@/features/achievements/components/achievements-shell";
import { BadgeSeriesList } from "@/features/achievements/components/badge-series-list";
import { AchievementsLoadError } from "@/features/achievements/components/load-error";
import { ProgressBar } from "@/features/achievements/components/progress-bar";
import { PANEL_CLASS } from "@/features/achievements/components/scope-card";
import { formatCount, formatEarnedDate } from "@/features/achievements/format";
import {
  getAchievementsPath,
  getBadgePath,
} from "@/features/achievements/paths";
import {
  createBadgeLookup,
  type BadgeProgress,
} from "@/features/achievements/progress";
import { getAchievementsOwner } from "@/features/achievements/queries/get-achievements-owner";
import { getPlayerAchievements } from "@/features/achievements/queries/get-player-achievements";
import { ShareBadgeButton } from "@/features/achievements/share/share-badge-button";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ userId: string; scope: string; badge: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { scope, badge } = await params;
  const name = getAchievement(scope, badge)?.name ?? "Achievement";
  return { title: `${name}`, robots: { index: false } };
}

function BadgeState({ badge }: { badge: BadgeProgress }) {
  const { earned, value, achievement } = badge;

  if (earned) {
    const date = formatEarnedDate(earned);
    return (
      <div className="text-sm font-semibold">
        {date ? `Earned ${date}` : "Earned before badges launched"}
      </div>
    );
  }
  return value > 0 ? (
    <div className="flex w-full max-w-60 flex-col gap-2">
      <div className="text-sm font-semibold">
        {formatCount(value)} of {formatCount(achievement.threshold)}
      </div>
      <ProgressBar badge={badge} />
    </div>
  ) : (
    <div className="text-muted-foreground text-sm">Not earned yet</div>
  );
}

export default async function BadgePage({ params }: Props) {
  const { userId, scope, badge: key } = await params;
  const achievement = getAchievement(scope, key);
  if (!achievement) return notFound();
  const owner = await getAchievementsOwner(userId);
  if (!owner) return notFound();

  const { username } = owner;
  const data = await getPlayerAchievements(owner.id);
  const lookup = data && createBadgeLookup(data);
  const badge = lookup?.get(achievement);

  return (
    <AchievementsShell>
      <div className="mx-auto max-w-lg @3xl/main:px-4 @3xl/main:py-10">
        {lookup && badge ? (
          <div
            className={cn(
              PANEL_CLASS,
              "max-@3xl/main:rounded-none max-@3xl/main:ring-0 relative overflow-hidden"
            )}
          >
            <Link
              prefetch={false}
              href={getAchievementsPath(username, achievement.scope)}
              aria-label="Close"
              className="absolute top-2.5 left-3 flex size-11 items-center justify-center"
            >
              <XIcon className="size-5.5" />
            </Link>
            <div className="flex flex-col items-center gap-3 px-6 pt-8 pb-5 text-center">
              <AchievementBadge
                achievement={achievement}
                locked={!badge.earned}
                size={150}
              />
              <div>
                <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-balance">
                  {achievement.name}
                </h1>
                <div className="text-muted-foreground mt-1">
                  {achievement.description}
                </div>
              </div>
              <BadgeState badge={badge} />
              {badge.earned && owner.isOwner && (
                <ShareBadgeButton
                  scope={achievement.scope}
                  badge={achievement.key}
                />
              )}
            </div>
            <BadgeSeriesList
              achievement={achievement}
              lookup={lookup}
              username={username}
            />
          </div>
        ) : (
          <div className="p-4">
            <AchievementsLoadError
              retryHref={getBadgePath(username, achievement)}
            />
          </div>
        )}
      </div>
    </AchievementsShell>
  );
}
