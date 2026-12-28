import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";
import { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { sortLeaderboardBySolveTime } from "../leaderboard-duration";

export interface GetLeaderboardsParams {
  groupId: string;
  mode: string;
  date: string;
}

export type SaltongLeaderboardEntry =
  Database["public"]["Functions"]["get_group_members_rounds"]["Returns"][number] & {
    elapsedSeconds?: number | null;
  };
export type HexLeaderboardEntry =
  Database["public"]["Functions"]["get_group_members_hex_rounds"]["Returns"][number];

export type LeaderboardEntry<TMode extends string> = TMode extends "hex"
  ? HexLeaderboardEntry
  : SaltongLeaderboardEntry;

export async function getLeaderboards(
  client: SupabaseClient<Database>,
  params: GetLeaderboardsParams
) {
  if (params.mode === "hex") {
    return client.rpc("get_group_members_hex_rounds", {
      p_group: params.groupId,
      p_date: params.date,
    });
  }

  const result = await client.rpc("get_group_members_rounds", {
    p_group: params.groupId,
    p_mode: params.mode,
    p_date: params.date,
  });
  return {
    ...result,
    data: result.data ? sortLeaderboardBySolveTime(result.data) : result.data,
  };
}

export const getCachedLeaderboards = cache(
  async (params: GetLeaderboardsParams) => {
    const client = await createClient();

    return await getLeaderboards(client, params);
  }
);
