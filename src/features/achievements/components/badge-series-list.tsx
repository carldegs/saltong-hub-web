import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AchievementBadge } from "../badge/achievement-badge";
import { formatCount, formatEarnedDate } from "../format";
import { SCOPE_INFO } from "../games";
import { getBadgePath } from "../paths";
import type { BadgeLookup, BadgeProgress } from "../progress";
import type { Achievement } from "../types";
import { ProgressBar } from "./progress-bar";

function getStatus({ achievement, earned, value }: BadgeProgress) {
  if (earned)
    return formatEarnedDate(earned) ?? "Earned before badges launched";
  return `${formatCount(achievement.threshold - value)} to go`;
}

/** Every level of a badge's series, with dates for the ones earned. */
export function BadgeSeriesList({
  achievement,
  lookup,
  username,
}: {
  achievement: Achievement;
  lookup: BadgeLookup;
  username: string;
}) {
  const { scope } = achievement;
  const series = lookup
    .getSeries(scope)
    .find((item) => item.series === achievement.series)!;
  if (series.badges.length < 2) return null;

  const { name, titleClass } = SCOPE_INFO[scope];

  return (
    <div className="border-t px-5 py-4">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className={cn("pb-0 text-lg font-bold tracking-tight", titleClass)}>
          {scope === "hub"
            ? series.label
            : `${name} ${series.label.toLowerCase()}`}
        </h2>
        <span className="text-muted-foreground text-sm">
          {series.earnedCount} of {series.badges.length}
        </span>
      </div>
      <ol>
        {series.badges.map((badge) => {
          const isNext = badge === series.next;
          const current = badge.achievement.id === achievement.id;
          return (
            <li key={badge.achievement.id}>
              <Link
                href={getBadgePath(username, badge.achievement)}
                prefetch={false}
                replace
                aria-current={current ? "page" : undefined}
                className="aria-[current]:bg-muted -mx-2 flex items-center gap-3.5 rounded-lg px-2 py-2"
              >
                <AchievementBadge
                  achievement={badge.achievement}
                  locked={!badge.earned}
                  size={52}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      "font-semibold",
                      !badge.earned && !isNext && "text-muted-foreground"
                    )}
                  >
                    {badge.achievement.name}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {getStatus(badge)}
                  </span>
                  {isNext && badge.value > 0 && (
                    <ProgressBar badge={badge} className="mt-1.5" />
                  )}
                </span>
                {badge.earned && (
                  <CheckIcon
                    aria-label="Earned"
                    strokeWidth={3}
                    className={cn("size-5 shrink-0", titleClass)}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
