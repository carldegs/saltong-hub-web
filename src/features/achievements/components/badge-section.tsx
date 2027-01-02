import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AchievementBadge } from "../badge/achievement-badge";
import { formatCount } from "../format";
import { SCOPE_INFO } from "../games";
import { getBadgePath } from "../paths";
import type { getSections } from "../sections";
import { ProgressBar } from "./progress-bar";
import { PANEL_CLASS } from "./scope-card";

type Section = ReturnType<typeof getSections>[number];

/** What's under a badge's name: earned, how far along, or how to earn it. */
function BadgeStatus({ badge }: { badge: Section["badges"][number] }) {
  const { achievement, earned, value, isNext } = badge;
  const { threshold, metric, description, scope } = achievement;

  if (earned) {
    return (
      <span
        className={cn(
          "flex items-center gap-1 text-[13px] font-semibold",
          SCOPE_INFO[scope].titleClass
        )}
      >
        <CheckIcon aria-hidden className="size-3.5" strokeWidth={3} />
        Earned
      </span>
    );
  }
  // A streak only counts toward the next one. Totals count toward them all.
  const showsCount = value > 0 && (isNext || !metric.endsWith("streak"));
  return (
    <>
      <span className="text-muted-foreground text-[13px] leading-snug text-balance">
        {showsCount
          ? `${formatCount(value)} of ${formatCount(threshold)}`
          : description}
      </span>
      {showsCount && isNext && (
        <ProgressBar badge={badge} className="h-1.5 w-19" />
      )}
    </>
  );
}

/** One group of badges on a game's page, earned or not. */
export function BadgeSection({
  section,
  username,
}: {
  section: Section;
  username: string;
}) {
  const { title, badges, earnedCount } = section;

  return (
    <section
      className={cn(PANEL_CLASS, "flex flex-col gap-5 p-4 @3xl/main:p-6")}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="pb-0 text-xl font-bold tracking-tight">{title}</h2>
        <span className="text-muted-foreground text-sm">
          {earnedCount} of {badges.length}
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-6 @3xl/main:grid-cols-7">
        {badges.map((badge) => (
          <li key={badge.achievement.id}>
            <Link
              href={getBadgePath(username, badge.achievement)}
              prefetch={false}
              className="flex flex-col items-center gap-1 rounded-lg text-center"
            >
              <AchievementBadge
                achievement={badge.achievement}
                locked={!badge.earned}
                className="size-19 @3xl/main:size-20"
              />
              <span className="mt-0.5 text-sm leading-tight font-semibold text-balance">
                {badge.achievement.name}
              </span>
              <BadgeStatus badge={badge} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
