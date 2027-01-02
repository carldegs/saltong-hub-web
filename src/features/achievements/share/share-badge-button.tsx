"use client";

import { Share2Icon } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { getAchievement } from "../catalog";
import { ShareDialog } from "./share-dialog";

/** Shares one badge from its own page. */
export function ShareBadgeButton({
  scope,
  badge,
}: Record<"scope" | "badge", string>) {
  const achievements = useMemo(
    () => [getAchievement(scope, badge) ?? []].flat(),
    [badge, scope]
  );

  return achievements.length ? (
    <ShareDialog achievements={achievements} source="badge_page">
      <Button className="h-11 px-5 font-semibold">
        <Share2Icon /> Share
      </Button>
    </ShareDialog>
  ) : null;
}
