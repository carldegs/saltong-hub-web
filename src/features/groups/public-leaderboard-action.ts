"use server";

import { createServiceRoleClient } from "@/lib/supabase/admin-server";
import { getFormattedDateInPh } from "@/utils/time";
import { getLeaderboards } from "./queries/get-leaderboards";
import {
  publicLeaderboardRows,
  validPublicLeaderboardRequest,
} from "./public-leaderboard-utils";
import { GLOBAL_LEADERBOARD_INVITE_CODE } from "./global-leaderboard";

export async function getPublicGlobalLeaderboard({
  date,
  mode,
}: {
  date: string;
  mode: string;
}) {
  if (!validPublicLeaderboardRequest(date, mode, getFormattedDateInPh())) {
    throw new Error("Invalid leaderboard request");
  }

  const supabase = createServiceRoleClient();
  const { data: group, error: groupError } = await supabase
    .from("groups")
    .select("id")
    .eq("inviteCode", GLOBAL_LEADERBOARD_INVITE_CODE)
    .eq("name", "Global Leaderboards")
    .maybeSingle();

  if (groupError || !group) throw new Error("Global leaderboard unavailable");

  const { data, error } = await getLeaderboards(supabase, {
    groupId: group.id,
    date,
    mode,
  });
  if (error) throw new Error("Global leaderboard unavailable");

  return publicLeaderboardRows(data ?? [], mode);
}
