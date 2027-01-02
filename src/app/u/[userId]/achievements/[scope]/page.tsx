import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAchievementsByScope } from "@/features/achievements/catalog";
import { AchievementsShell } from "@/features/achievements/components/achievements-shell";
import { BadgeSection } from "@/features/achievements/components/badge-section";
import { AchievementsLoadError } from "@/features/achievements/components/load-error";
import { ScopeIcon } from "@/features/achievements/components/scope-icon";
import { isAchievementScope, SCOPE_INFO } from "@/features/achievements/games";
import { getAchievementsPath } from "@/features/achievements/paths";
import { createBadgeLookup } from "@/features/achievements/progress";
import { getAchievementsOwner } from "@/features/achievements/queries/get-achievements-owner";
import { getPlayerAchievements } from "@/features/achievements/queries/get-player-achievements";
import { getSections } from "@/features/achievements/sections";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ userId: string; scope: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { scope } = await params;
  const name = isAchievementScope(scope) ? `${SCOPE_INFO[scope].name} ` : "";
  return {
    title: `${name}Achievements | Saltong Hub`,
    robots: { index: false },
  };
}

export default async function ScopeAchievementsPage({ params }: Props) {
  const { userId, scope } = await params;
  if (!isAchievementScope(scope)) return notFound();
  const owner = await getAchievementsOwner(userId);
  if (!owner) return notFound();

  const { username } = owner;
  const data = await getPlayerAchievements(owner.id);
  const sections = data && getSections(createBadgeLookup(data), scope);

  return (
    <AchievementsShell>
      <div className="mx-auto flex max-w-236 flex-col gap-4 px-4 pt-7 pb-12 @3xl/main:gap-6 @3xl/main:px-6 @3xl/main:pt-10 @3xl/main:pb-16">
        <div className="flex items-center gap-2.5">
          <Link
            prefetch={false}
            href={getAchievementsPath(username)}
            aria-label="Back to achievements"
            className="-ml-3 flex size-11 shrink-0 items-center justify-center"
          >
            <ArrowLeftIcon className="size-5.5" />
          </Link>
          <ScopeIcon scope={scope} />
          <h1
            className={cn(
              "text-[23px] font-bold tracking-tight @3xl/main:text-[28px]",
              SCOPE_INFO[scope].titleClass
            )}
          >
            {SCOPE_INFO[scope].name}
          </h1>
          {sections && (
            <span className="text-muted-foreground ml-auto text-[15px] whitespace-nowrap">
              {sections.reduce((sum, section) => sum + section.earnedCount, 0)}{" "}
              of {getAchievementsByScope(scope).length}
            </span>
          )}
        </div>
        {sections ? (
          sections.map((section) => (
            <BadgeSection
              key={section.title}
              section={section}
              username={username}
            />
          ))
        ) : (
          <AchievementsLoadError
            retryHref={getAchievementsPath(username, scope)}
          />
        )}
      </div>
    </AchievementsShell>
  );
}
