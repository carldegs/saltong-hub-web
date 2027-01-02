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
import { trackRound } from "@/features/achievements/unlocks/round-unlocks";
import { saveSaltongRound } from "../actions";
import type { SaltongMode, SaltongUserRound } from "../types";

export type PendingSaltongSave = {
  round: SaltongUserRound;
  /** The puzzle's number, for the player's stats. */
  roundId?: number;
  saveRef: string;
};

export const readPendingSaltongSave = (
  userId: string,
  mode: string,
  date: string
) => readPendingSave<PendingSaltongSave>(userId, mode, date);

/** Keeps guesses that haven't reached the server yet on screen. */
export function withPendingSaltongSave(
  saved: SaltongUserRound | null,
  pending: PendingSaltongSave | null
) {
  const savedGrid = saved?.grid ?? "";
  const pendingGrid = pending?.round.grid ?? "";
  return pending &&
    !saved?.endedAt &&
    pendingGrid.length > savedGrid.length &&
    pendingGrid.startsWith(savedGrid)
    ? pending.round
    : saved;
}

/**
 * Saves a round through the server, which checks it and awards badges. A save
 * that fails stays on this device and is tried again when the connection returns
 * or any page opens.
 */
export function useCheckedSaltongSave({
  enabled,
  userId,
  mode,
  date,
  roundId,
  onRoundFinished,
}: {
  enabled: boolean;
  userId: string;
  mode: SaltongMode;
  date: string;
  roundId?: number;
  /** Runs once, when the server accepts the guess that ends the round. */
  onRoundFinished: (round: SaltongUserRound) => void;
}) {
  const queryClient = useQueryClient();
  const queryKey = ["saltong-user-round", { mode, date, userId }];

  const { mutate } = useMutation({
    // Saves for one round go out in the order they were made.
    scope: { id: `saltong-round:${userId}:${mode}:${date}` },
    // Fail right away when offline, so the player sees that it isn't saved.
    networkMode: "always",
    retry: (failures, error) =>
      failures < 2 &&
      !(error instanceof SaveError && error.reason !== "failed"),
    mutationFn: async ({ round, saveRef }: PendingSaltongSave) => {
      const result = await saveSaltongRound({
        mode,
        date,
        grid: round.grid ?? "",
        saveRef,
      });
      if (!result.ok) throw new SaveError(result.reason);
      return result;
    },
    onMutate: ({ round }) => {
      if (round.endedAt) trackRound(userId, mode, date).saving();
    },
    onSuccess: (result, { round, saveRef }) => {
      trackRound(userId, mode, date).saved(result.unlocked);
      hideSaveFailed();
      const pending = readPendingSaltongSave(userId, mode, date);
      const isLatest = !pending || pending.saveRef === saveRef;
      if (isLatest) {
        clearPendingSave(userId, mode, date);
        queryClient.setQueryData(queryKey, result.round);
      }
      if (result.status === "conflict") {
        clearPendingSave(userId, mode, date);
        queryClient.setQueryData(queryKey, result.round);
        showSaveConflict();
      } else if (round.endedAt) {
        // When it's gone already, ResendSaves sent it and updated the stats.
        if (pending?.saveRef === saveRef) onRoundFinished(result.round);
        queryClient.invalidateQueries({ queryKey: ["leaderboards"] });
      }
    },
    onError: (error, save) => {
      const reason = error instanceof SaveError ? error.reason : "failed";
      if (reason === "invalid") {
        clearPendingSave(userId, mode, date);
        queryClient.invalidateQueries({ queryKey });
      }
      const retry = () => mutate(save);
      trackRound(userId, mode, date).failed(reason, retry);
      showSaveFailed(reason, retry);
    },
  });

  const save = useCallback(
    (round: SaltongUserRound) => {
      const pending = { round, roundId, saveRef: crypto.randomUUID() };
      writePendingSave(userId, mode, date, pending);
      queryClient.setQueryData(
        ["saltong-user-round", { mode, date, userId }],
        round
      );
      mutate(pending);
    },
    [date, mode, mutate, queryClient, roundId, userId]
  );

  // Pick up a save that didn't finish last time.
  useResume(enabled, () => {
    const pending = readPendingSaltongSave(userId, mode, date);
    if (pending) {
      queryClient.setQueryData<SaltongUserRound | null>(
        ["saltong-user-round", { mode, date, userId }],
        (saved) => withPendingSaltongSave(saved ?? null, pending)
      );
      mutate(pending);
    }
  });

  return save;
}
