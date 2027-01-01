import { describe, expect, it, vi } from "vitest";
import type { HexUserRound } from "../types";

vi.mock("../actions", () => ({ saveHexRound: vi.fn() }));

import { withPendingHexSaves } from "./checked-save";

const keys = { userId: "player", date: "2027-01-01" };
const now = "2027-01-01T04:00:00.000Z";
const saved = (guessedWords: string, isRevealed = false) =>
  ({
    ...keys,
    guessedWords,
    isRevealed,
    liveScore: 5,
    startedAt: "earlier",
  }) as HexUserRound;

describe("withPendingHexSaves", () => {
  it("returns the saved round when nothing is waiting", () => {
    const round = saved("wala");
    expect(withPendingHexSaves(round, keys, [], now)).toBe(round);
    expect(withPendingHexSaves(null, keys, [], now)).toBeNull();
  });

  it("starts a round from the first waiting word", () => {
    expect(
      withPendingHexSaves(null, keys, [{ saveRef: "1", word: "wala" }], now)
    ).toMatchObject({ ...keys, guessedWords: "wala", startedAt: now });
  });

  it("adds waiting words once, and keeps the saved score", () => {
    const pending = [
      { saveRef: "1", word: "wala" },
      { saveRef: "2", word: "lana" },
    ];
    expect(
      withPendingHexSaves(saved("dalaw,wala"), keys, pending, now)
    ).toMatchObject({
      guessedWords: "dalaw,wala,lana",
      liveScore: 5,
      startedAt: "earlier",
      isRevealed: false,
    });
  });

  it("reveals right away, and adds no words after a saved reveal", () => {
    expect(
      withPendingHexSaves(saved("wala"), keys, [{ saveRef: "1" }], now)
    ).toMatchObject({ isRevealed: true, guessedWords: "wala" });
    expect(
      withPendingHexSaves(
        saved("wala", true),
        keys,
        [{ saveRef: "1", word: "lana" }],
        now
      )?.guessedWords
    ).toBe("wala");
  });
});
