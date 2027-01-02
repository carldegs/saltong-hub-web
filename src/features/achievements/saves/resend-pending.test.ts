import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => ({
  saltong: vi.fn(),
  hex: vi.fn(),
  sudoku: vi.fn(),
  mathinik: vi.fn(),
}));
vi.mock("@/features/saltong/actions", () => ({
  saveSaltongRound: save.saltong,
}));
vi.mock("@/features/hex/actions", () => ({ saveHexRound: save.hex }));
vi.mock("@/features/sudoku/actions", () => ({ saveSudokuRound: save.sudoku }));
vi.mock("@/features/mathinik/actions", () => ({
  saveMathinikRound: save.mathinik,
}));

import { listPendingSaves, writePendingSave } from "./pending-saves";
import { resendPendingSaves } from "./resend-pending";

const date = "2026-12-01";
const ok = (round: unknown = {}) => ({
  ok: true,
  status: "saved",
  round,
  unlocked: [],
});
const wordRound = (ended = true) => ({
  saveRef: "word",
  roundId: 7,
  round: { grid: "bahay", endedAt: ended ? "now" : null },
});

describe("resendPendingSaves", () => {
  beforeEach(() => {
    // Saved keys are own properties, as they are in a browser.
    const localStorage = Object.create({
      getItem(this: Record<string, string>, key: string) {
        return this[key] ?? null;
      },
      setItem(this: Record<string, string>, key: string, value: string) {
        this[key] = value;
      },
      removeItem(this: Record<string, string>, key: string) {
        delete this[key];
      },
    });
    vi.stubGlobal("window", { localStorage });
    Object.values(save).forEach((mock) => mock.mockReset());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends every game's results, and only this player's", async () => {
    writePendingSave("me", "classic", date, wordRound());
    writePendingSave("me", "hex", date, [
      { saveRef: "1", word: "bahay" },
      { saveRef: "2" },
    ]);
    writePendingSave("me", "sudoku", `${date}:hard`, {
      saveRef: "s",
      result: { grid: "1" },
    });
    writePendingSave("me", "mathinik", date, { saveRef: "m", result: {} });
    writePendingSave("someone-else", "mini", date, wordRound());
    save.saltong.mockResolvedValue(ok({ isCorrect: true }));
    [save.hex, save.sudoku, save.mathinik].forEach((mock) =>
      mock.mockResolvedValue(ok())
    );

    expect(await resendPendingSaves("me")).toEqual({
      sent: 5,
      finished: [{ mode: "classic", round: { isCorrect: true }, roundId: 7 }],
    });
    expect(save.saltong).toHaveBeenCalledOnce();
    expect(save.hex.mock.calls.map(([input]) => input.word)).toEqual([
      "bahay",
      undefined,
    ]);
    expect(save.sudoku).toHaveBeenCalledWith({ grid: "1", saveRef: "s" });
    expect(listPendingSaves("me")).toEqual([]);
    expect(listPendingSaves("someone-else")).toHaveLength(1);
  });

  it("keeps a result when the server can't be reached", async () => {
    writePendingSave("me", "classic", date, wordRound());
    save.saltong.mockRejectedValue(new Error("offline"));
    expect((await resendPendingSaves("me")).sent).toBe(0);
    save.saltong.mockResolvedValue({ ok: false, reason: "failed" });
    expect((await resendPendingSaves("me")).sent).toBe(0);
    expect(listPendingSaves("me")).toHaveLength(1);
  });

  it("drops a result the server says is wrong", async () => {
    writePendingSave("me", "classic", date, wordRound());
    save.saltong.mockResolvedValue({ ok: false, reason: "invalid" });
    expect((await resendPendingSaves("me")).sent).toBe(0);
    expect(listPendingSaves("me")).toEqual([]);
  });

  it("doesn't count a round twice when the game page sent it first", async () => {
    writePendingSave("me", "classic", date, wordRound());
    save.saltong.mockImplementation(async () => {
      window.localStorage.removeItem(`pending-save:me:classic:${date}`);
      return ok({ isCorrect: true });
    });
    expect(await resendPendingSaves("me")).toEqual({ sent: 0, finished: [] });
  });

  it("keeps newer guesses that were added while sending", async () => {
    writePendingSave("me", "classic", date, wordRound(false));
    save.saltong.mockImplementation(async () => {
      writePendingSave("me", "classic", date, {
        ...wordRound(),
        saveRef: "newer",
      });
      return ok();
    });
    expect((await resendPendingSaves("me")).finished).toEqual([]);
    expect(listPendingSaves("me")).toHaveLength(1);
  });
});
