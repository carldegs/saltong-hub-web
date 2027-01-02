"use client";

import { Loader2Icon } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { hideSaveFailed } from "../saves/save-toasts";
import type { SaveFailure } from "../saves/types";
import { useAchievementsUi } from "./achievements-ui";
import { useRoundUnlocks, type RoundUnlocks } from "./round-unlocks";
import { UnlockCard } from "./unlock-card";
import { getUnlockedAchievements } from "./unlocked-achievements";

const FAILURES: Record<SaveFailure, { title: string; text: string }> = {
  failed: {
    title: "Your result wasn’t saved",
    text: "It’s kept on this device. Check your connection and try again.",
  },
  "signed-out": {
    title: "You’re signed out",
    text: "Your result is kept on this device. Sign in again to save it.",
  },
  invalid: {
    title: "This result couldn’t be saved",
    text: "It doesn’t match this round.",
  },
};

const NOTICE_CLASS =
  "bg-card flex min-h-18 items-center gap-4 rounded-xl px-4 py-3 ring-1 ring-black/10 dark:ring-white/15";

export function RoundAchievementsView({
  state,
  /** Hex saves every word, so its results don't wait for one. */
  onlyUnlocks = false,
}: {
  state: RoundUnlocks;
  onlyUnlocks?: boolean;
}) {
  const { status, unlocked, failure } = state;
  const achievements = getUnlockedAchievements(unlocked);

  if (achievements.length || onlyUnlocks || status === "saved") {
    return <UnlockCard achievements={achievements} />;
  }
  if (status === "saving") {
    return (
      <div role="status" className={NOTICE_CLASS}>
        <Loader2Icon
          aria-hidden
          className="text-muted-foreground size-6 shrink-0 animate-spin"
        />
        <div>
          <div className="font-semibold">Saving your result</div>
          <div className="text-muted-foreground text-sm">
            New badges will show up here.
          </div>
        </div>
      </div>
    );
  }

  const { title, text } = FAILURES[failure?.reason ?? "failed"];
  return (
    <div role="alert" className={NOTICE_CLASS}>
      <div className="flex-1">
        <div className="font-semibold">{title}</div>
        <div className="text-muted-foreground text-sm">{text}</div>
      </div>
      {failure?.reason === "failed" && (
        <Button variant="outline" className="h-11" onClick={failure.retry}>
          Retry
        </Button>
      )}
    </div>
  );
}

/** New badges in a game's results, or how the save is going. */
export function RoundAchievements({
  userId = "unauthenticated",
  game,
  round,
  onlyUnlocks,
}: {
  userId?: string;
  game: string;
  round: string;
  onlyUnlocks?: boolean;
}) {
  const enabled = useAchievementsUi();
  const state = useRoundUnlocks(userId, game, round);
  const failed = enabled && !onlyUnlocks && state?.status === "failed";

  // This card says the same as the message, so show only one of them.
  useEffect(() => {
    if (failed) hideSaveFailed();
  }, [failed, state]);

  return enabled && state ? (
    <RoundAchievementsView state={state} onlyUnlocks={onlyUnlocks} />
  ) : null;
}
