"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { getFormattedDateInPh } from "@/utils/time";
import { recordSudokuHint, startSudokuRound } from "../actions";
import type { SudokuMode } from "../types";

/** Only today's Hard and Bathala rounds have a no-hints badge. */
export const isHintTracked = (date: string, mode: SudokuMode, today: string) =>
  date === today && (mode === "hard" || mode === "bathala");

/**
 * Tracks hints for the no-hints badges. Tracking starts on an untouched board,
 * and the first hint is recorded before it's shown.
 */
export function useHintTracking({
  enabled,
  date,
  mode,
  isFresh,
  hintCount,
}: {
  enabled: boolean;
  date: string;
  mode: SudokuMode;
  isFresh: boolean;
  hintCount: number;
}) {
  const { mutate: start } = useMutation({
    retry: 3,
    mutationFn: async () => {
      if (mode !== "hard" && mode !== "bathala") return;
      const result = await startSudokuRound({ date, mode });
      if (!result.ok && result.reason === "failed") {
        throw new Error("Hint tracking didn't start");
      }
    },
  });

  const started = useRef(false);
  useEffect(() => {
    if (!enabled || !isFresh || started.current) return;
    if (!isHintTracked(date, mode, getFormattedDateInPh())) return;
    started.current = true;
    start();
  }, [date, enabled, isFresh, mode, start]);

  const { mutateAsync: record, isPending } = useMutation({
    networkMode: "always",
    mutationFn: async () => {
      if (mode !== "hard" && mode !== "bathala") return true;
      const result = await recordSudokuHint({ date, mode });
      // Signed out: show the hint. It still counts on this device, which is
      // enough to rule out the badge.
      return result.ok || result.reason !== "failed";
    },
  });

  /** Resolves to false when the hint shouldn't be shown yet. */
  const recordHint = useCallback(async () => {
    const isTracked =
      enabled && isHintTracked(date, mode, getFormattedDateInPh());
    // One hint is enough to rule out the badge, so later ones don't wait.
    if (!isTracked || hintCount > 0) return true;
    return record().catch(() => false);
  }, [date, enabled, hintCount, mode, record]);

  return { recordHint, isRecording: isPending };
}
