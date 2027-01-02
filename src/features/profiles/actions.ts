"use server";

import { z } from "zod";
import { arePublicProfilesEnabled } from "@/lib/feature-switches";
import { createClient } from "@/lib/supabase/server";
import { PROFILE_VISIBILITIES, type ProfileVisibility } from "./types";

/** Changes who can open the signed-in player's profile. */
export async function setProfileVisibility(
  input: ProfileVisibility
): Promise<{ ok: boolean }> {
  const visibility = z.enum(PROFILE_VISIBILITIES).safeParse(input);
  if (!visibility.success || !(await arePublicProfilesEnabled()))
    return { ok: false };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const playerId = claims?.claims?.sub;
  if (!playerId) return { ok: false };

  const { data, error } = await supabase
    .from("profiles")
    .update({ visibility: visibility.data })
    .eq("id", playerId)
    .select("visibility")
    .maybeSingle();
  if (error) console.error("Could not change profile visibility", error);

  return { ok: !error && data?.visibility === visibility.data };
}
