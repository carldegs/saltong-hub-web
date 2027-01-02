"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  clearPendingSave,
  readPendingSave,
  writePendingSave,
} from "@/features/achievements/saves/pending-saves";
import {
  hideSaveFailed,
  showSaveConflict,
  showSaveFailed,
} from "@/features/achievements/saves/save-toasts";
import { SaveError } from "@/features/achievements/saves/types";
import { useResume } from "@/features/achievements/saves/use-resume";
import { useAchievementsUi } from "@/features/achievements/unlocks/achievements-ui";
import { trackRound } from "@/features/achievements/unlocks/round-unlocks";
import { showUnlockToast } from "@/features/achievements/unlocks/unlock-toast";
import { saveHexRound } from "../actions";
import type { HexUserRound, HexUserRoundPrimaryKeys } from "../types";

/** One accepted word, or a reveal when there's no word. */
export type PendingHexSave = { saveRef: string; word?: string };

export const readPendingHexSaves = (userId: string, date: string) =>
  readPendingSave<PendingHexSave[]>(userId, "hex", date) ?? [];

export function removePendingHexSave(
  userId: string,
  date: string,
  saveRef: string
) {
  const left = readPendingHexSaves(userId, date).filter(
    (save) => save.saveRef !== saveRef
  );
  if (left.length) writePendingSave(userId, "hex", date, left);
  else clearPendingSave(userId, "hex", date);
}

/** Keeps words on screen while they're on their way to the server. */
export function withPendingHexSaves(
  saved: HexUserRound | null,
  { userId, date }: HexUserRoundPrimaryKeys,
  pending: PendingHexSave[],
  now = new Date().toISOString()
): HexUserRound | null {
  if (!pending.length) return saved;

  const words = (saved?.guessedWords ?? "").split(",").filter(Boolean);
  const added = saved?.isRevealed
    ? []
    : pending.flatMap(({ word }) => word ?? []);

  return {
    isTopRank: false,
    isTopRankWhileLive: null,
    liveScore: null,
    vaultScore: null,
    startedAt: now,
    updatedAt: now,
    ...saved,
    userId,
    date,
    guessedWords: [...new Set([...words, ...added])].join(","),
    isRevealed: !!saved?.isRevealed || pending.some(({ word }) => !word),
  };
}

/**
 * Saves words and reveals through the server, which checks them and awards
 * badges. They wait in line on this device and go out in order, so typing fast
 * or losing the connection can't lose a word.
 */
export function useCheckedHexSave({ userId, date }: HexUserRoundPrimaryKeys) {
  const queryClient = useQueryClient();
  const showsUnlocks = useAchievementsUi();

  const showRound = useCallback(
    (update: (saved: HexUserRound | null) => HexUserRound | null) =>
      queryClient.setQueryData<HexUserRound | null>(
        ["hex-user-round", { userId, date }],
        (current) =>
          withPendingHexSaves(
            update(current ?? null),
            { userId, date },
            readPendingHexSaves(userId, date)
          )
      ),
    [date, queryClient, userId]
  );

  const { mutate: sendPending } = useMutation({
    scope: { id: `hex-round:${userId}:${date}` },
    // Fail right away when offline, so the player sees that it isn't saved.
    networkMode: "always",
    retry: (failures, error) =>
      failures < 2 &&
      !(error instanceof SaveError && error.reason !== "failed"),
    mutationFn: async () => {
      let sent = 0;
      let next: PendingHexSave | undefined;
      while ((next = readPendingHexSaves(userId, date)[0])) {
        const { saveRef, word } = next;
        const result = await saveHexRound({ date, word, saveRef });
        if (!result.ok && result.reason !== "invalid") {
          throw new SaveError(result.reason);
        }

        removePendingHexSave(userId, date, saveRef);
        if (!result.ok) {
          // Trying again won't help, so drop it and show what is saved.
          showSaveFailed("invalid", () => {});
          queryClient.invalidateQueries({
            queryKey: ["hex-user-round", { userId, date }],
          });
          continue;
        }

        showRound(() => result.round);
        const added = trackRound(userId, "hex", date).saved(result.unlocked);
        if (showsUnlocks) showUnlockToast(added);
        if (result.status === "conflict") {
          showSaveConflict("You already revealed the answers for this round.");
        }
        sent += 1;
      }
      return sent;
    },
    onSuccess: (sent) => {
      if (!sent) return;
      hideSaveFailed();
      queryClient.invalidateQueries({ queryKey: ["leaderboards"] });
    },
    onError: (error) =>
      showSaveFailed(error instanceof SaveError ? error.reason : "failed", () =>
        sendPending()
      ),
  });

  const add = useCallback(
    (word?: string) => {
      writePendingSave(userId, "hex", date, [
        ...readPendingHexSaves(userId, date),
        { saveRef: crypto.randomUUID(), word },
      ]);
      showRound((saved) => saved);
      sendPending();
    },
    [date, sendPending, showRound, userId]
  );

  const resume = useCallback(() => {
    if (!readPendingHexSaves(userId, date).length) return;
    showRound((saved) => saved);
    sendPending();
  }, [date, sendPending, showRound, userId]);

  return {
    saveWord: add,
    reveal: useCallback(() => add(), [add]),
    resume,
  };
}

/** Sends anything that didn't reach the server last time. */
export function useResumeHexSaves({
  enabled,
  ...round
}: HexUserRoundPrimaryKeys & { enabled: boolean }) {
  const { resume } = useCheckedHexSave(round);
  useResume(enabled, resume);
}
