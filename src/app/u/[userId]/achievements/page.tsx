import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import HomeNavbarBrand from "@/app/components/home-navbar-brand";
import { Navbar } from "@/components/shared/navbar";
import { ACHIEVEMENTS } from "@/features/achievements/catalog";
import { HubBanner } from "@/features/achievements/components/hub-banner";
import { AchievementsLoadError } from "@/features/achievements/components/load-error";
import { ScopeCard } from "@/features/achievements/components/scope-card";
import { SweepCard } from "@/features/achievements/components/sweep-card";
import { createBadgeLookup, getSweeps } from "@/features/achievements/progress";
import { getAchievementsOwner } from "@/features/achievements/queries/get-achievements-owner";
import { getPlayerAchievements } from "@/features/achievements/queries/get-player-achievements";
import { ACHIEVEMENT_SCOPES } from "@/features/achievements/types";

export const metadata: Metadata = {
  title: "Achievements | Saltong Hub",
  robots: { index: false },
};

export default async function AchievementsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const owner = await getAchievementsOwner(userId);
  if (!owner) return notFound();

  const profilePath = `/u/${owner.username}`;
  const data = await getPlayerAchievements(owner.id);
  const lookup = data && createBadgeLookup(data);

  return (
    <div className="grid min-h-dvh w-full grid-rows-[auto_1fr]">
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <main className="dark:bg-background @container/main bg-[#F5F5F5]">
        <HubBanner className="flex flex-col gap-4 pt-6 pb-6 @3xl/main:gap-6 @3xl/main:pt-10 @3xl/main:pb-12">
          <div className="flex items-center gap-1">
            <Link
              prefetch={false}
              href={profilePath}
              aria-label="Back to profile"
              className="-ml-3 flex size-11 shrink-0 items-center justify-center"
            >
              <ArrowLeftIcon className="size-5.5" />
            </Link>
            <h1 className="text-[27px] leading-tight font-extrabold tracking-tighter @3xl/main:text-[40px]">
              Achievements
            </h1>
            {lookup && (
              <div className="ml-auto text-[15px] whitespace-nowrap text-[#B9BFBC] @3xl/main:text-lg">
                <b className="text-xl tracking-tight text-white @3xl/main:text-[28px]">
                  {lookup.earnedCount}
                </b>{" "}
                of {ACHIEVEMENTS.length}
              </div>
            )}
          </div>
          {lookup && (
            <div className="grid gap-3 @3xl/main:grid-cols-2 @3xl/main:gap-6">
              {getSweeps(data, lookup).map((sweep) => (
                <SweepCard key={sweep.title} sweep={sweep} canPlay />
              ))}
            </div>
          )}
        </HubBanner>
        <div className="mx-auto max-w-272 px-4 pt-4 pb-10 @3xl/main:px-6 @3xl/main:pt-8 @3xl/main:pb-14">
          {lookup ? (
            <div className="grid gap-4 @3xl/main:grid-cols-2 @3xl/main:gap-6">
              {ACHIEVEMENT_SCOPES.map((scope) => (
                <ScopeCard key={scope} scope={scope} lookup={lookup} />
              ))}
            </div>
          ) : (
            <AchievementsLoadError retryHref={`${profilePath}/achievements`} />
          )}
        </div>
      </main>
    </div>
  );
}
