import type { BadgeLookup } from "./progress";
import type { AchievementScope, AchievementSeries } from "./types";

type Section = { title: string; series: AchievementSeries[] };

const WORD_SECTIONS: Section[] = [
  { title: "Wins", series: ["volume"] },
  { title: "Win streaks", series: ["streak"] },
  { title: "Guesses", series: ["first-guess", "last-guess", "three-or-fewer"] },
];

/** How one game's badges are grouped on its page. */
const SECTIONS: Record<AchievementScope, Section[]> = {
  classic: WORD_SECTIONS,
  mini: WORD_SECTIONS,
  max: WORD_SECTIONS,
  hex: [
    { title: "Magaling", series: ["volume"] },
    { title: "Magaling streaks", series: ["streak"] },
    { title: "Pangrams", series: ["pangrams"] },
    { title: "Bathala", series: ["bathala"] },
  ],
  sudoku: [
    { title: "Solves", series: ["volume"] },
    { title: "Solve streaks", series: ["streak"] },
    { title: "Bathala streaks", series: ["bathala-streak"] },
    { title: "Challenges", series: ["no-hints", "difficulty-tour"] },
  ],
  mathinik: [
    { title: "Exact solves", series: ["volume"] },
    { title: "Solve streaks", series: ["streak"] },
    { title: "Challenges", series: ["three-steps"] },
  ],
  hub: [
    { title: "Saltong Sweep", series: ["saltong-sweep"] },
    { title: "Hub Daily Sweep", series: ["hub-sweep"] },
    { title: "Every game", series: ["hub-explorer"] },
  ],
};

/** One game's badges in the sections its page shows. */
export function getSections(lookup: BadgeLookup, scope: AchievementScope) {
  const groups = lookup.getSeries(scope);

  return SECTIONS[scope].map(({ title, series }) => {
    const included = groups.filter((group) => series.includes(group.series));
    return {
      title,
      badges: included.flatMap((group) =>
        group.badges.map((badge) => ({
          ...badge,
          isNext: badge === group.next,
        }))
      ),
      earnedCount: included.reduce((sum, group) => sum + group.earnedCount, 0),
    };
  });
}
