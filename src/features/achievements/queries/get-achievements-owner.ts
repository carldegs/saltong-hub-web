import { cache } from "react";
import { getCachedProfileById } from "@/features/profiles/queries/get-profile";
import { isAchievementsUiEnabled } from "@/lib/feature-switches";
import { createClient } from "@/lib/supabase/server";

/**
 * Finds whose achievements a `/u/<username or id>` page shows, or null if this
 * visitor can't see them. For now players can only see their own.
 */
export const getAchievementsOwner = cache(async (usernameOrId: string) => {
  if (!(await isAchievementsUiEnabled())) return null;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const playerId = data?.claims?.sub;
  if (!playerId) return null;

  const { data: profile } = await getCachedProfileById(playerId);
  const requested = decodeURIComponent(usernameOrId);
  return profile && [profile.id, profile.username].includes(requested)
    ? profile
    : null;
});
