"use server";

import { z } from "zod";
import { runSave } from "@/features/achievements/saves/run-save";
import type { SaveResult } from "@/features/achievements/saves/types";
import type { HexUserRound } from "./types";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Leave out the word to reveal the answers. */
  word: z
    .string()
    .regex(/^[a-z]+$/i)
    .max(64)
    .optional(),
  saveRef: z.string().uuid(),
});

export async function saveHexRound(
  input: z.input<typeof schema>
): Promise<SaveResult<HexUserRound>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { date, word, saveRef } = parsed.data;

  return runSave<HexUserRound>((client, playerId) =>
    client.rpc("save_hex_round", {
      p_user: playerId,
      p_date: date,
      // The generated types don't know that this can be empty.
      p_word: (word ?? null) as string,
      p_reveal: !word,
      p_save_ref: saveRef,
    })
  );
}
