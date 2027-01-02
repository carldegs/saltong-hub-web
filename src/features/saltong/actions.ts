"use server";

import { z } from "zod";
import { runSave } from "@/features/achievements/saves/run-save";
import type { SaveResult } from "@/features/achievements/saves/types";
import type { SaltongUserRound } from "./types";

const schema = z.object({
  mode: z.enum(["classic", "mini", "max"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  grid: z
    .string()
    .regex(/^[a-z]+$/i)
    .max(64),
  saveRef: z.string().uuid(),
});

export async function saveSaltongRound(
  input: z.input<typeof schema>
): Promise<SaveResult<SaltongUserRound>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { mode, date, grid, saveRef } = parsed.data;

  return runSave<SaltongUserRound>((client, playerId) =>
    client.rpc("save_saltong_round", {
      p_user: playerId,
      p_mode: mode,
      p_date: date,
      p_grid: grid,
      p_save_ref: saveRef,
    })
  );
}
