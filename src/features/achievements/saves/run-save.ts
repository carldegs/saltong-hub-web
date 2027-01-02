import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { areCheckedSavesEnabled } from "@/lib/feature-switches";
import { createServiceRoleClient } from "@/lib/supabase/admin-server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type { SaveResult } from "./types";

const responseSchema = z.object({
  status: z.enum(["saved", "conflict", "invalid"]),
  round: z.unknown(),
  unlocked: z
    .array(z.object({ scope: z.string(), key: z.string() }))
    .default([]),
});

/**
 * Runs one checked save for the signed-in player. `save` gets their ID from the
 * session, never from the request, and returns what the database function said.
 */
export async function runSave<Round>(
  save: (
    client: SupabaseClient<Database>,
    playerId: string
  ) => PromiseLike<{ data: unknown; error: unknown }>
): Promise<SaveResult<Round>> {
  if (!areCheckedSavesEnabled()) return { ok: false, reason: "failed" };

  const session = await createClient();
  const { data: claimsData } = await session.auth.getClaims();
  const playerId = claimsData?.claims?.sub;
  if (!playerId) return { ok: false, reason: "signed-out" };

  const { data, error } = await save(createServiceRoleClient(), playerId);
  const response = responseSchema.safeParse(data);
  if (error || !response.success) {
    console.error("Could not save a round", error ?? response.error);
    return { ok: false, reason: "failed" };
  }

  const { status, round, unlocked } = response.data;
  if (status === "invalid") return { ok: false, reason: "invalid" };
  return { ok: true, status, round: round as Round, unlocked };
}
