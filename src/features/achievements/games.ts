import { HEX_CONFIG } from "@/features/hex/config";
import { MATHINIK_CONFIG } from "@/features/mathinik/config";
import { SALTONG_CONFIG } from "@/features/saltong/config";
import { SUDOKU_CONFIG } from "@/features/sudoku/config";
import { ACHIEVEMENT_SCOPES, type AchievementScope } from "./types";

type ScopeInfo = {
  name: string;
  /** For use next to a badge name, such as "Classic". */
  shortName: string;
  icon: string;
  iconDark?: string;
  playPath: string;
  /** The game's name in its own color. */
  titleClass: string;
  /** Progress bars and dots. */
  fillClass: string;
};

const { classic, mini, max } = SALTONG_CONFIG.modes;

/** How each game looks on the achievements pages. */
export const SCOPE_INFO: Record<AchievementScope, ScopeInfo> = {
  classic: {
    name: classic.displayName,
    shortName: "Classic",
    icon: classic.icon,
    playPath: "/play",
    titleClass: "text-[#2D8B4F] dark:text-[#38E18C]",
    fillClass: "bg-[#38E18C]",
  },
  mini: {
    name: mini.displayName,
    shortName: "Mini",
    icon: mini.icon,
    playPath: "/play/mini",
    titleClass: "text-[#2E5FA8] dark:text-[#7DB5F4]",
    fillClass: "bg-[#499AEE]",
  },
  max: {
    name: max.displayName,
    shortName: "Max",
    icon: max.icon,
    playPath: "/play/max",
    titleClass: "text-[#C43131] dark:text-[#FF8080]",
    fillClass: "bg-[#F04A4A]",
  },
  hex: {
    name: HEX_CONFIG.displayName,
    shortName: "Hex",
    icon: HEX_CONFIG.icon,
    playPath: "/play/hex",
    titleClass: "text-[#5B46C3] dark:text-[#B99CFF]",
    fillClass: "bg-[#8F63F6]",
  },
  sudoku: {
    name: SUDOKU_CONFIG.displayName,
    shortName: "Sudoku",
    icon: SUDOKU_CONFIG.icon,
    playPath: "/play/sudoku",
    titleClass: "text-[#B45309] dark:text-[#F7AA22]",
    fillClass: "bg-[#F59E0B]",
  },
  mathinik: {
    name: MATHINIK_CONFIG.displayName,
    shortName: "Mathinik",
    icon: MATHINIK_CONFIG.icon,
    playPath: MATHINIK_CONFIG.path,
    titleClass: "text-[#267F8F] dark:text-[#26D8C8]",
    fillClass: "bg-[#26D8C8]",
  },
  hub: {
    name: "Across the Hub",
    shortName: "Hub",
    icon: "/hub.svg",
    iconDark: "/hub-light.svg",
    playPath: "/",
    titleClass: "text-foreground",
    fillClass: "bg-foreground",
  },
};

export const isAchievementScope = (value: string): value is AchievementScope =>
  ACHIEVEMENT_SCOPES.some((scope) => scope === value);
