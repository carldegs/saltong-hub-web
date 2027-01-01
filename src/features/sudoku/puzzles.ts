import { unstable_cache } from "next/cache";
import { Grid } from "./generator";
import { getSudokuSeed } from "./seeds";
import type { SudokuMode } from "./types";
import { getSudokuModeConfig } from "./utils";

/**
 * A day's puzzle. Everyone gets the same one, and the hard ones are slow to
 * make, so each is made once and reused, also after a new deployment. Change the
 * key when the generator starts making different puzzles.
 */
export const getSudokuPuzzle = unstable_cache(
  async (date: string, mode: SudokuMode) => {
    const { puzzle, solution } = new Grid().generate({
      seed: getSudokuSeed(date, mode),
      removalRange: getSudokuModeConfig(mode).removalRange,
    });
    return { puzzle, solution };
  },
  ["sudoku-puzzle-v1"]
);
