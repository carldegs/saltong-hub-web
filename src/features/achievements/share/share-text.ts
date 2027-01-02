import { canonicalUrl } from "@/lib/seo";
import { SCOPE_INFO } from "../games";
import type { Achievement } from "../types";

/** Never includes who earned the badge or anything about the puzzle. */
export function getShareText(achievements: Achievement[]) {
  const [{ name, scope }] = achievements;
  const sameGame =
    scope !== "hub" && achievements.every((item) => item.scope === scope);
  const what =
    achievements.length === 1 ? name : `${achievements.length} new badges`;
  const where = sameGame ? `in ${SCOPE_INFO[scope].name}` : "on Saltong Hub";
  const link = canonicalUrl(sameGame ? SCOPE_INFO[scope].playPath : "/");

  return `I earned ${what} ${where}! ${link}`;
}

export const getShareFileName = (achievements: Achievement[]) =>
  achievements.length === 1
    ? `saltong-${achievements[0].id.replace("/", "-")}.png`
    : "saltong-new-badges.png";

/** Breaks text into as few lines as fit, with lines of similar length. */
export function splitLines(text: string, maxLength: number): string[] {
  const words = text.split(" ");
  const wrap = (limit: number) =>
    words.reduce<string[]>((lines, word) => {
      const last = lines.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= limit) {
        return [...lines.slice(0, -1), `${last} ${word}`];
      }
      return [...lines, word];
    }, []);

  const count = wrap(maxLength).length;
  let limit = Math.ceil(text.length / count);
  while (limit < maxLength && wrap(limit).length > count) limit += 1;
  return wrap(Math.min(limit, maxLength));
}
