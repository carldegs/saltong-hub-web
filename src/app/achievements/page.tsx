import { notFound, redirect } from "next/navigation";
import { getAchievementsPath } from "@/features/achievements/paths";
import { getCachedProfileById } from "@/features/profiles/queries/get-profile";
import { isAchievementsUiEnabled } from "@/lib/feature-switches";
import { createClient } from "@/lib/supabase/server";

/** A short link to the signed-in player's own achievements. */
export default async function MyAchievementsPage() {
  if (!(await isAchievementsUiEnabled())) return notFound();

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const playerId = data?.claims?.sub;
  if (!playerId) redirect("/auth?returnTo=/achievements");

  const { data: profile } = await getCachedProfileById(playerId);
  if (!profile) return notFound();
  redirect(getAchievementsPath(profile.username));
}
