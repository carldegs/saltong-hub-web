import { describe, expect, it, vi } from "vitest";
import { readRoundUnlocks, trackRound } from "./round-unlocks";

const first = { scope: "classic", key: "volume-1" };
const second = { scope: "hub", key: "first-sweep" };

describe("trackRound", () => {
  it("returns each badge only once, even when a save is repeated", () => {
    const round = trackRound("player", "classic", "2026-09-10");
    expect(round.saved([first])).toEqual([first]);
    expect(round.saved([first, second])).toEqual([second]);
    expect(round.saved([first])).toEqual([]);
    expect(readRoundUnlocks("player", "classic", "2026-09-10")).toEqual({
      status: "saved",
      unlocked: [first, second],
    });
  });

  it("keeps earlier badges when a later save fails, then clears the failure", () => {
    const round = trackRound("player", "hex", "2026-09-10");
    round.saved([first]);
    const retry = vi.fn();
    round.failed("failed", retry);
    expect(readRoundUnlocks("player", "hex", "2026-09-10")).toEqual({
      status: "failed",
      unlocked: [first],
      failure: { reason: "failed", retry },
    });
    round.saving();
    expect(
      readRoundUnlocks("player", "hex", "2026-09-10")?.failure
    ).toBeUndefined();
  });

  it("keeps players, games, and rounds apart", () => {
    trackRound("player", "mini", "2026-09-10").saved([first]);
    expect(readRoundUnlocks("other", "mini", "2026-09-10")).toBeUndefined();
    expect(readRoundUnlocks("player", "max", "2026-09-10")).toBeUndefined();
    expect(readRoundUnlocks("player", "mini", "2026-09-11")).toBeUndefined();
  });
});
