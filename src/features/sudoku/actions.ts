"use server";

import { z } from "zod";
import { runSave } from "@/features/achievements/saves/run-save";
import type { SaveResult } from "@/features/achievements/saves/types";
import { isFormattedDateInFuture } from "@/utils/time";
import { Grid } from "./generator";
import { getSudokuSeed } from "./seeds";
import type { SudokuUserRound } from "./types";
import {
  getSudokuModeConfig,
  getSudokuRoundIdFromDate,
  isSudokuDateBeforeStart,
} from "./utils";

const roundSchema = z.object({
  date: z.string().date(),
  mode: z.enum(["hard", "bathala"]),
});

export type TrackedSudokuRound = z.infer<typeof roundSchema>;

/** Starts tracking hints on an untouched board, for the no-hints badges. */
export const startSudokuRound = async (input: TrackedSudokuRound) =>
  trackSudokuRound("start_sudoku_round", input);

/** Records the first hint. Call this before showing it. */
export const recordSudokuHint = async (input: TrackedSudokuRound) =>
  trackSudokuRound("record_sudoku_hint", input);

async function trackSudokuRound(
  event: "start_sudoku_round" | "record_sudoku_hint",
  input: TrackedSudokuRound
): Promise<SaveResult<unknown>> {
  const parsed = roundSchema.safeParse(input);
  if (!parsed.success || isSudokuDateBeforeStart(parsed.data.date)) {
    return { ok: false, reason: "invalid" };
  }
  const { date, mode } = parsed.data;

  return runSave((client, playerId) =>
    client.rpc(event, {
      p_user: playerId,
      p_date: date,
      p_mode: mode,
      p_round_id: getSudokuRoundIdFromDate(date),
    })
  );
}

const count = z.number().int().min(0).max(100_000);
const schema = z.object({
  date: z.string().date(),
  mode: z.enum(["easy", "medium", "hard", "bathala"]),
  /** All 81 numbers, row by row. */
  grid: z.string().regex(/^[1-9]{81}$/),
  startedAt: z.string().datetime(),
  moveCount: count,
  hintCount: count,
  mistakeCount: count,
  saveRef: z.string().uuid(),
});

export type SudokuResult = Omit<z.input<typeof schema>, "saveRef">;

export async function saveSudokuRound(
  input: z.input<typeof schema>
): Promise<SaveResult<SudokuUserRound>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { date, mode, grid, startedAt, saveRef, ...counts } = parsed.data;

  if (isFormattedDateInFuture(date) || isSudokuDateBeforeStart(date)) {
    return { ok: false, reason: "invalid" };
  }

  return runSave<SudokuUserRound>(async (client, playerId) => {
    const { solution } = new Grid().generate({
      seed: getSudokuSeed(date, mode),
      removalRange: getSudokuModeConfig(mode).removalRange,
    });
    if (solution.join("") !== grid) {
      return { data: { status: "invalid" }, error: null };
    }

    return client.rpc("save_sudoku_round", {
      p_user: playerId,
      p_date: date,
      p_mode: mode,
      p_round_id: getSudokuRoundIdFromDate(date),
      p_grid: grid,
      p_started_at: startedAt,
      p_move_count: counts.moveCount,
      p_hint_count: counts.hintCount,
      p_mistake_count: counts.mistakeCount,
      p_save_ref: saveRef,
    });
  });
}
