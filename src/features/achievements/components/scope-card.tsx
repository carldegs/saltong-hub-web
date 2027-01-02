import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AchievementBadge } from "../badge/achievement-badge";
import { getAchievementsByScope } from "../catalog";
import { SCOPE_INFO } from "../games";
import { getAchievementsPath, getBadgePath } from "../paths";
import type { BadgeLookup } from "../progress";
import type { AchievementScope } from "../types";
import { ProgressBar } from "./progress-bar";
import { ScopeIcon } from "./scope-icon";

export const PANEL_CLASS =
  "bg-card rounded-xl ring-1 ring-black/10 dark:ring-white/15";

/** One game's badges at a glance: one per series, and the next to go for. */
export function ScopeCard({
  scope,
  lookup,
  username,
}: {
  scope: AchievementScope;
  lookup: BadgeLookup;
  username: string;
}) {
  const { name, titleClass, fillClass } = SCOPE_INFO[scope];
  const series = lookup.getSeries(scope);
  const total = getAchievementsByScope(scope).length;
  const earnedCount = series.reduce((sum, item) => sum + item.earnedCount, 0);
  const [next] = lookup.getClosest([scope]);
  const hub = scope === "hub";

  return (
    <section
      className={cn(
        PANEL_CLASS,
        "flex flex-col gap-5 p-4 @3xl/main:p-6",
        hub && "@3xl/main:col-span-2"
      )}
    >
      <div className="flex items-center gap-3">
        <ScopeIcon scope={scope} />
        <div className="min-w-0">
          <h2
            className={cn(
              "pb-0 text-lg leading-tight font-bold tracking-tight",
              titleClass
            )}
          >
            {name}
          </h2>
          <div className="text-muted-foreground text-sm">
            {earnedCount} of {total} earned
          </div>
        </div>
        <Link
          prefetch={false}
          href={getAchievementsPath(username, scope)}
          aria-label={`See all ${total} ${name} badges`}
          className="-mr-1.5 ml-auto flex h-11 items-center gap-0.5 px-1.5 text-[15px] font-semibold whitespace-nowrap"
        >
          See all
          <ChevronRightIcon aria-hidden className="size-4.25" />
        </Link>
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col gap-5",
          hub && "@3xl/main:flex-row @3xl/main:items-center @3xl/main:gap-10"
        )}
      >
        <ul
          className={cn(
            "grid flex-1 items-start gap-1",
            hub ? "grid-cols-3" : "grid-cols-5"
          )}
        >
          {series.map((item) => (
            <li key={item.series}>
              <Link
                href={getBadgePath(username, item.best.achievement)}
                prefetch={false}
                className={cn(
                  "flex min-w-0 flex-col items-center text-center text-[13px] leading-tight font-semibold @3xl/main:text-sm",
                  !item.earnedCount && "text-muted-foreground"
                )}
              >
                <AchievementBadge
                  achievement={item.best.achievement}
                  locked={!item.best.earned}
                  className="size-14.5 @3xl/main:size-18"
                />
                <span
                  aria-hidden
                  className="mt-2 mb-1.5 flex h-1.5 gap-0.75 @3xl/main:gap-1"
                >
                  {item.badges.length > 1 &&
                    item.badges.map((badge) => (
                      <span
                        key={badge.achievement.id}
                        className={cn(
                          "size-1.25 rounded-full @3xl/main:size-1.5",
                          badge.earned
                            ? fillClass
                            : "bg-[#CBD0D3] dark:bg-[#4B5157]"
                        )}
                      />
                    ))}
                </span>
                {item.label}
                <span className="sr-only">
                  , {item.earnedCount} of {item.badges.length} earned
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div
          className={cn(
            "flex min-h-12 items-center gap-3.5 border-t pt-4",
            hub && "@3xl/main:flex-1 @3xl/main:border-0 @3xl/main:pt-0"
          )}
        >
          {next ? (
            <Link
              href={getBadgePath(username, next.achievement)}
              prefetch={false}
              className="flex min-w-0 flex-1 items-center gap-3.5"
            >
              <AchievementBadge
                achievement={next.achievement}
                locked
                size={48}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">
                    Next: {next.achievement.name}
                  </span>
                  {next.value > 0 && (
                    <span className="text-muted-foreground">
                      {next.value.toLocaleString("en-US")}/
                      {next.achievement.threshold.toLocaleString("en-US")}
                    </span>
                  )}
                </div>
                {next.value > 0 ? (
                  <ProgressBar badge={next} />
                ) : (
                  <div className="text-muted-foreground">
                    {next.achievement.description}
                  </div>
                )}
              </div>
            </Link>
          ) : (
            <div className="text-sm font-semibold">All badges earned</div>
          )}
        </div>
      </div>
    </section>
  );
}
