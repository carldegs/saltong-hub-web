import { PencilIcon } from "lucide-react";
import Link from "next/link";
import ProfileAvatar from "@/app/components/profile-avatar";
import { Button } from "@/components/ui/button";
import { AchievementBadge } from "@/features/achievements/badge/achievement-badge";
import { HubBanner } from "@/features/achievements/components/hub-banner";
import { SCOPE_INFO } from "@/features/achievements/games";
import { getBestBadges } from "@/features/achievements/highlights";
import { getBadgePath } from "@/features/achievements/paths";
import type { BadgeLookup } from "@/features/achievements/progress";
import { CopyProfileLink } from "@/features/profiles/components/copy-profile-link";
import { cn } from "@/lib/utils";

const BUTTON_CLASS =
  "h-11 border-[#59605D] bg-transparent px-4 text-[15px] font-semibold text-white hover:bg-white/10 hover:text-white dark:border-[#59605D] dark:bg-transparent dark:hover:bg-white/10";

/** Who the player is, next to their best badges. */
export function ProfileBanner({
  displayName,
  username,
  avatarUrl,
  lookup,
  isOwner,
  isPublic,
}: {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  lookup: BadgeLookup | null;
  /** Visitors can't edit. */
  isOwner: boolean;
  /** The link only works for others when the profile is public. */
  isPublic: boolean;
}) {
  const best = lookup ? getBestBadges(lookup, 5) : [];

  return (
    <HubBanner className="flex flex-col gap-5 py-7 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between @3xl/main:gap-10 @3xl/main:py-14">
      <div className="flex min-w-0 flex-col gap-5 @3xl/main:gap-6">
        <div className="flex items-center gap-4 @3xl/main:gap-6">
          <ProfileAvatar
            path={avatarUrl ?? ""}
            fallback={username}
            className="size-19 shrink-0 @3xl/main:size-28"
            fallbackClassName="size-full"
          />
          <div className="min-w-0">
            <h1 className="text-[27px] leading-tight font-extrabold tracking-tighter wrap-anywhere @3xl/main:text-[40px]">
              {displayName}
            </h1>
            <div className="mt-1 text-[#B9BFBC] @3xl/main:text-lg">
              @{username}
            </div>
          </div>
        </div>
        {(isOwner || isPublic) && (
          <div className="flex gap-2">
            {isOwner && (
              <Button asChild variant="outline" className={BUTTON_CLASS}>
                <Link prefetch={false} href="/settings/account">
                  <PencilIcon />
                  Edit
                </Link>
              </Button>
            )}
            {isPublic && (
              <CopyProfileLink
                username={username}
                label="Copy link"
                className={BUTTON_CLASS}
              />
            )}
          </div>
        )}
      </div>
      {best.length > 0 && (
        <div className="flex flex-col gap-3.5 @3xl/main:w-140 @3xl/main:shrink-0 @3xl/main:gap-4.5">
          <h2 className="pb-0 text-base font-semibold tracking-normal text-[#B9BFBC]">
            Best badges
          </h2>
          <ul className="dark grid grid-cols-4 gap-1 @3xl/main:grid-cols-5">
            {best.map(({ achievement }, index) => (
              <li
                key={achievement.id}
                className={cn(index === 4 && "hidden @3xl/main:block")}
              >
                <Link
                  href={getBadgePath(username, achievement)}
                  prefetch={false}
                  className="flex flex-col items-center text-center"
                >
                  <AchievementBadge
                    achievement={achievement}
                    className="size-18 @3xl/main:size-24"
                  />
                  <span className="mt-2 text-[13px] leading-tight font-semibold text-balance @3xl/main:text-sm">
                    {achievement.name}
                  </span>
                  <span className="mt-0.5 text-[13px] text-[#B9BFBC] @3xl/main:text-sm">
                    {SCOPE_INFO[achievement.scope].shortName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </HubBanner>
  );
}
