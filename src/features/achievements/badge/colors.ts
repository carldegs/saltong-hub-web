import type { AchievementScope, BadgeTier } from "../types";

/** Six steps per game, from the dark first badge to the pale last one. */
export const TIER_COLORS: Record<
  Exclude<AchievementScope, "hub">,
  readonly [string, string, string, string, string, string]
> = {
  classic: ["#1C4932", "#26704A", "#2E9B63", "#38E18C", "#9DEEBD", "#D6F7E5"],
  mini: ["#102943", "#1F466F", "#2F659E", "#499AEE", "#99C6F7", "#D6E8FC"],
  max: ["#471717", "#732525", "#A13333", "#F04A4A", "#FDA19B", "#FDDEDE"],
  hex: ["#2C1B52", "#462E7D", "#6142AA", "#8F63F6", "#BCA8FD", "#E6DCFE"],
  sudoku: ["#6B2804", "#904706", "#B66808", "#F59E0B", "#FBC987", "#FEEBC8"],
  mathinik: ["#023335", "#085D5B", "#138B83", "#26D8C8", "#95E9DF", "#CFF6F2"],
};

export const HUB_DARK = "#252827";
export const HUB_PALE = "#EFFFF7";

/** The four-color edge on the hardest badge of a series. */
export const HUB_EDGE = ["#38E18C", "#8759F3", "#499AEE", "#E23B3B"] as const;

/** Word games, Hex, Sudoku, and Mathinik. */
export const GAME_FAMILY_COLORS = [
  "#38E18C",
  "#8759F3",
  "#F59E0B",
  "#26D8C8",
] as const;

/** Classic, Mini, and Max. */
export const WORD_GAME_COLORS = ["#38E18C", "#499AEE", "#E23B3B"] as const;

export type BadgeColors = {
  plate: string;
  symbol: string;
  number: string;
  rim: "none" | "line" | "hub";
  /** The color of a "line" rim. */
  rimColor?: string;
};

export function getBadgeColors(
  scope: AchievementScope,
  tier: BadgeTier
): BadgeColors {
  if (scope === "hub") {
    return tier <= 3
      ? {
          plate: HUB_DARK,
          symbol: HUB_PALE,
          number: HUB_PALE,
          rim: tier === 1 ? "none" : "line",
          rimColor: HUB_PALE,
        }
      : {
          plate: HUB_PALE,
          symbol: HUB_DARK,
          number: HUB_DARK,
          rim: tier === 6 ? "hub" : "none",
        };
  }

  const ramp = TIER_COLORS[scope];
  const [dark, , , bright, , pale] = ramp;
  const symbol = tier === 1 ? bright : tier <= 3 ? pale : dark;

  return {
    plate: ramp[tier - 1],
    symbol,
    number: symbol,
    rim: tier === 6 ? "hub" : "none",
  };
}

/** Locked badges are gray and follow the light or dark theme. */
export const LOCKED_COLORS: BadgeColors = {
  plate: "var(--badge-locked-plate)",
  symbol: "var(--badge-locked-symbol)",
  number: "var(--badge-locked-number)",
  rim: "none",
};
