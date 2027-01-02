import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, getAchievement } from "../catalog";
import { getShareFileName, getShareText, splitLines } from "./share-text";

const pick = (...ids: string[]) =>
  ids.map((id) => {
    const [scope, key] = id.split("/");
    return getAchievement(scope, key)!;
  });

describe("getShareText", () => {
  it("names one badge and links to its game", () => {
    expect(getShareText(pick("hex/volume-1"))).toBe(
      "I earned First Magaling in Saltong Hex! https://saltong.com/play/hex"
    );
  });

  it("links Hub badges to the Hub", () => {
    const [sweep] = ACHIEVEMENTS.filter(({ scope }) => scope === "hub");
    expect(getShareText([sweep])).toBe(
      `I earned ${sweep.name} on Saltong Hub! https://saltong.com/`
    );
  });

  it("counts several badges, and names the game when they share one", () => {
    expect(getShareText(pick("max/volume-1", "max/volume-10"))).toBe(
      "I earned 2 new badges in Saltong Max! https://saltong.com/play/max"
    );
    expect(getShareText(pick("max/volume-1", "mini/volume-10"))).toBe(
      "I earned 2 new badges on Saltong Hub! https://saltong.com/"
    );
  });
});

describe("getShareFileName", () => {
  it("is safe to use as a file name", () => {
    expect(getShareFileName(pick("max/volume-1"))).toBe(
      "saltong-max-volume-1.png"
    );
    expect(getShareFileName(pick("max/volume-1", "max/volume-10"))).toBe(
      "saltong-new-badges.png"
    );
  });
});

describe("splitLines", () => {
  it("keeps short text on one line and balances long text", () => {
    expect(splitLines("First Win", 17)).toEqual(["First Win"]);
    expect(
      splitLines("Win 10 live Classic rounds in three guesses", 34)
    ).toEqual(["Win 10 live Classic", "rounds in three guesses"]);
  });

  it("keeps every word of every badge, within the limit", () => {
    for (const { name, description } of ACHIEVEMENTS) {
      for (const [text, limit] of [
        [name, 17],
        [description, 34],
      ] as const) {
        const lines = splitLines(text, limit);
        expect(lines.join(" ")).toBe(text);
        expect(
          Math.max(...lines.map((line) => line.length))
        ).toBeLessThanOrEqual(limit);
      }
    }
  });
});
