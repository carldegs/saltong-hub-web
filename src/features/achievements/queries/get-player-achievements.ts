import { cache } from "react";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/supabase/admin-server";
import type { PlayerAchievements } from "../progress";

const schema = z.object({
  earned: z.array(
    z.object({
      scope: z.string(),
      key: z.string(),
      earnedAt: z.string().nullable(),
      recordedAt: z.string(),
    })
  ),
  progress: z.array(
    z.object({
      scope: z.string(),
      metric: z.string(),
      value: z.number(),
      best: z.number(),
    })
  ),
  today: z.object({
    won: z.array(z.string()),
    lost: z.array(z.string()),
    hexDoneEarlier: z.boolean(),
  }),
});

/**
 * Reads one player's badges and progress, or null if that fails. This skips the
 * database's own access rules, so check who is asking first.
 */
export const getPlayerAchievements = cache(
  async (playerId: string): Promise<PlayerAchievements | null> => {
    const { data, error } = await createServiceRoleClient().rpc(
      "get_achievements",
      { p_user: playerId }
    );
    const parsed = schema.safeParse(data);
    if (error || !parsed.success) {
      console.error("Could not load achievements", error ?? parsed.error);
      return null;
    }
    return parsed.data;
  }
);
