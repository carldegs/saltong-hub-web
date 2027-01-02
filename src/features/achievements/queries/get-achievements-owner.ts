import { cache } from "react";
import {
  getCachedProfileById,
  getCachedProfileByUsername,
} from "@/features/profiles/queries/get-profile";
import {
  arePublicProfilesEnabled,
  isAchievementsUiEnabled,
} from "@/lib/feature-switches";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Finds whose pages a `/u/<username or id>` address shows, or null if this
 * visitor can't see them. Every page and its metadata must check this before
 * reading anything else, because later reads skip the database's access rules.
 */
export const getAchievementsOwner = cache(async (usernameOrId: string) => {
  if (!(await isAchievementsUiEnabled())) return null;
  const requested = decode(usernameOrId);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const visitorId = data?.claims?.sub;
  if (visitorId) {
    const { data: own } = await getCachedProfileById(visitorId);
    if (own && [own.id, own.username].includes(requested)) {
      return { ...own, isOwner: true };
    }
  }

  if (!(await arePublicProfilesEnabled())) return null;
  const { data: profile } = UUID.test(requested)
    ? await getCachedProfileById(requested)
    : await getCachedProfileByUsername(requested);
  return profile?.visibility === "public"
    ? { ...profile, isOwner: false }
    : null;
});
