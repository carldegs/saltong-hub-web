import { createClient } from "@/lib/supabase/server";

/**
 * Launch switches for achievements. Each is an environment variable, and all
 * are off unless set to "true". Read them on the server and pass the result
 * down, so changing one needs no code change.
 *
 * They can also be a list of player IDs, separated by commas.
 * Then only those players see the screens. Use it to try something on a few
 * players first.
 */
async function isOnForPlayer(value: string | undefined) {
  if (!value) return false;
  if (value === "true") return true;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  return !!id && value.split(",").some((item) => item.trim() === id);
}

/** Achievements pages, the new profile, unlock messages, and sharing. */
export const isAchievementsUiEnabled = () =>
  isOnForPlayer(process.env.ACHIEVEMENTS_UI_ENABLED);

/** The profile visibility setting and public profiles. */
export const arePublicProfilesEnabled = () =>
  isOnForPlayer(process.env.PUBLIC_PROFILES_ENABLED);
