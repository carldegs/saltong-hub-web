import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { AchievementBadge } from "@/features/achievements/badge/achievement-badge";
import { ACHIEVEMENTS } from "@/features/achievements/catalog";
import { ProgressBar } from "@/features/achievements/components/progress-bar";
import { PANEL_CLASS } from "@/features/achievements/components/scope-card";
import { formatCount } from "@/features/achievements/format";
import { SCOPE_INFO } from "@/features/achievements/games";
import {
  getClosestBadges,
  getLatestBadges,
} from "@/features/achievements/highlights";
import {
  getAchievementsPath,
  getBadgePath,
} from "@/features/achievements/paths";
import type { BadgeLookup } from "@/features/achievements/progress";
import { cn } from "@/lib/utils";

const HEADING_CLASS = "text-muted-foreground text-[15px] font-semibold";

/** The total, the latest badges, and the ones a player is closest to. */
export function AchievementsPanel({
  lookup,
  username,
  className,
}: {
  lookup: BadgeLookup;
  username: string;
  className?: string;
}) {
  const latest = getLatestBadges(lookup, 3);
  const closest = getClosestBadges(lookup, 3);

  return (
    <section
      className={cn(
        PANEL_CLASS,
        "flex flex-col gap-6 p-4 @3xl/main:p-6",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="pb-0 text-[22px] font-bold tracking-tight">
            Achievements
          </h2>
          <div className="text-muted-foreground text-[15px]">
            {lookup.earnedCount} of {ACHIEVEMENTS.length} earned
          </div>
        </div>
        <Link
          prefetch={false}
          href={getAchievementsPath(username)}
          className="-mr-1.5 flex h-11 items-center gap-1 px-1.5 text-[15px] font-semibold"
          aria-label="See all achievements"
        >
          See all
          <ChevronRightIcon aria-hidden className="size-4.5" />
        </Link>
      </div>

      {latest.length > 0 && (
        <div className="flex flex-col gap-3.5">
          <h3 className={HEADING_CLASS}>Latest</h3>
          <ul className="grid grid-cols-3 gap-1">
            {latest.map(({ achievement }) => (
              <li key={achievement.id}>
                <Link
                  href={getBadgePath(username, achievement)}
                  prefetch={false}
                  className="flex flex-col items-center text-center"
                >
                  <AchievementBadge achievement={achievement} size={72} />
                  <span className="mt-1.5 text-[13px] leading-tight font-semibold text-balance">
                    {achievement.name}
                  </span>
                  <span className="text-muted-foreground mt-0.5 text-xs">
                    {SCOPE_INFO[achievement.scope].shortName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {closest.length > 0 && (
        <div
          className={cn(
            "flex flex-col gap-4",
            latest.length && "border-t pt-5"
          )}
        >
          <h3 className={HEADING_CLASS}>
            {latest.length ? "Almost there" : "Start with these"}
          </h3>
          <ul className="flex flex-col gap-4">
            {closest.map((badge) => {
              const { achievement, value } = badge;
              return (
                <li key={achievement.id}>
                  <Link
                    href={getBadgePath(username, achievement)}
                    prefetch={false}
                    className="flex items-center gap-3.5"
                  >
                    <AchievementBadge
                      achievement={achievement}
                      locked
                      size={52}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex justify-between gap-2 text-[15px]">
                        <span className="font-semibold">
                          {achievement.name}{" "}
                          <span className="text-muted-foreground font-normal">
                            {SCOPE_INFO[achievement.scope].shortName}
                          </span>
                        </span>
                        {value > 0 && (
                          <span className="text-muted-foreground">
                            {formatCount(value)}/
                            {formatCount(achievement.threshold)}
                          </span>
                        )}
                      </span>
                      {value > 0 ? (
                        <ProgressBar badge={badge} />
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          {achievement.description}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
