"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  clearPendingSave,
  readPendingSave,
  writePendingSave,
} from "./pending-saves";
import { hideSaveFailed, showSaveFailed } from "./save-toasts";
import { SaveError, type SaveResult } from "./types";

type PendingResult<T> = { saveRef: string; result: T };

/**
 * Saves a finished round through the server, for games that save once at the
 * end. A save that fails stays on this device and is tried again when the page
 * reopens.
 */
export function useResultSave<T>({
  enabled,
  userId = "unauthenticated",
  game,
  round,
  send,
}: {
  enabled: boolean;
  userId?: string;
  game: string;
  round: string;
  send: (result: T, saveRef: string) => Promise<SaveResult<unknown>>;
}) {
  const { mutate } = useMutation({
    scope: { id: `${game}-round:${userId}:${round}` },
    // Fail right away when offline, so the player sees that it isn't saved.
    networkMode: "always",
    retry: (failures, error) =>
      failures < 2 &&
      !(error instanceof SaveError && error.reason !== "failed"),
    mutationFn: async ({ saveRef, result }: PendingResult<T>) => {
      const response = await send(result, saveRef);
      if (!response.ok) throw new SaveError(response.reason);
      return response;
    },
    onSuccess: () => {
      clearPendingSave(userId, game, round);
      hideSaveFailed();
    },
    onError: (error, pending) => {
      const reason = error instanceof SaveError ? error.reason : "failed";
      if (reason === "invalid") clearPendingSave(userId, game, round);
      showSaveFailed(reason, () => mutate(pending));
    },
  });

  const resumed = useRef(false);
  useEffect(() => {
    if (!enabled || resumed.current) return;
    resumed.current = true;
    const pending = readPendingSave<PendingResult<T>>(userId, game, round);
    if (pending) mutate(pending);
  }, [enabled, game, mutate, round, userId]);

  return useCallback(
    (result: T) => {
      if (!enabled) return;
      const pending = { saveRef: crypto.randomUUID(), result };
      writePendingSave(userId, game, round, pending);
      mutate(pending);
    },
    [enabled, game, mutate, round, userId]
  );
}
