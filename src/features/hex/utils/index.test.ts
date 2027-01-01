import { describe, expect, it } from "vitest";
import { getRankScoreMap, getWordScore } from ".";

// supabase/tests/04_hex_achievements.test.sql checks the same values, because
// the database scores Hex words too.
describe("Hex scoring", () => {
  it.each([
    ["wala", 1],
    ["dalaw", 5],
    ["dalawa", 6],
    ["dalawin", 14],
    ["dinadalaw", 16],
  ])("scores %s as %i in a six-letter round", (word, score) => {
    expect(getWordScore(word, 6)).toBe(score);
  });

  it.each([
    [100, 15, 90],
    [99, 14, 89],
    [106, 15, 95],
    [107, 16, 96],
    [284, 42, 255],
    [7, 1, 6],
  ])("sets the cutoffs for a maximum of %i", (max, magaling, bathala) => {
    const score = (name: string) =>
      getRankScoreMap(max).find((rank) => rank.name === name)?.score;
    expect(score("magaling")).toBe(magaling);
    expect(score("bathala")).toBe(bathala);
  });
});
