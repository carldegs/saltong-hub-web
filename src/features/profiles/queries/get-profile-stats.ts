import { Database } from "@/lib/supabase/types";
import { SupabaseClient } from "@supabase/supabase-js";
import { createServiceRoleClient } from "@/lib/supabase/admin-server";

export default function getSaltongProfileStats(
  client: SupabaseClient<Database>,
  userId: string
) {
  return client.from("saltong-user-stats").select().match({ userId });
}

/**
 * Reads one player's word game stats for a profile page. This skips the
 * database's own access rules, so check who is asking first.
 */
export const getPlayerWordStats = (playerId: string) =>
  getSaltongProfileStats(createServiceRoleClient(), playerId);
