import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ runSave: vi.fn(), rpc: vi.fn() }));
vi.mock("@/features/achievements/saves/run-save", () => ({
  runSave: mocks.runSave,
}));

import { recordSudokuHint, saveSudokuRound, startSudokuRound } from "./actions";
import { Grid } from "./generator";
import { getSudokuSeed } from "./seeds";
import { getSudokuModeConfig } from "./utils";

const date = "2026-12-01";
const solutionFor = (mode: "easy" | "hard") =>
  new Grid()
    .generate({
      seed: getSudokuSeed(date, mode),
      removalRange: getSudokuModeConfig(mode).removalRange,
    })
    .solution.join("");
const input = {
  date,
  mode: "easy" as const,
  grid: solutionFor("easy"),
  startedAt: "2026-12-01T04:00:00.000Z",
  moveCount: 50,
  hintCount: 1,
  mistakeCount: 2,
  saveRef: "00000000-0000-4000-8000-000000000001",
};

describe("saveSudokuRound", () => {
  beforeEach(() => {
    mocks.runSave.mockImplementation((save) =>
      save({ rpc: mocks.rpc }, "player")
    );
  });
  afterEach(() => {
    mocks.runSave.mockReset();
    mocks.rpc.mockReset();
  });

  it("saves the solution of that day's puzzle", async () => {
    await saveSudokuRound(input);
    expect(mocks.rpc).toHaveBeenCalledWith(
      "save_sudoku_round",
      expect.objectContaining({
        p_user: "player",
        p_date: date,
        p_mode: "easy",
        p_round_id: 102,
        p_grid: input.grid,
        p_hint_count: 1,
      })
    );
  });

  it("rejects a grid that isn't this puzzle's solution", async () => {
    await expect(
      saveSudokuRound({ ...input, grid: solutionFor("hard") })
    ).resolves.toMatchObject({ data: { status: "invalid" } });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["an unfinished grid", { grid: `${input.grid.slice(1)}0` }],
    ["a date before the first puzzle", { date: "2026-08-21" }],
    ["a date in the future", { date: "2999-01-01" }],
    ["a date that doesn't exist", { date: "2026-02-31" }],
    ["a negative count", { hintCount: -1 }],
  ])("rejects %s", async (_, change) => {
    await expect(saveSudokuRound({ ...input, ...change })).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(mocks.runSave).not.toHaveBeenCalled();
  });

  it("tracks hints for the player in the session", async () => {
    await startSudokuRound({ date, mode: "hard" });
    await recordSudokuHint({ date, mode: "bathala" });
    const round = { p_user: "player", p_date: date, p_round_id: 102 };
    expect(mocks.rpc.mock.calls).toEqual([
      ["start_sudoku_round", { ...round, p_mode: "hard" }],
      ["record_sudoku_hint", { ...round, p_mode: "bathala" }],
    ]);
  });
});
