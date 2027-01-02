"use server";

import { z } from "zod";
import { runSave } from "@/features/achievements/saves/run-save";
import type { SaveResult } from "@/features/achievements/saves/types";
import { isFormattedDateInFuture } from "@/utils/time";
import { MathinikGenerator } from "./generator";
import { checkMathinikSolution } from "./solution";
import type { MathinikUserRound } from "./type";
import {
  getMathinikRoundIdFromDate,
  isMathinikDateBeforeStart,
  MATHINIK_OPERATORS,
} from "./utils";

const inputSchema = z.object({
  from: z.enum(["deck", "step"]),
  index: z.number().int().min(0).max(20),
});
const schema = z.object({
  date: z.string().date(),
  steps: z
    .array(
      z.object({
        first: inputSchema,
        operator: z.enum(MATHINIK_OPERATORS),
        second: inputSchema,
      })
    )
    .min(1)
    .max(5),
  startedAt: z.string().datetime(),
  saveRef: z.string().uuid(),
});

export type MathinikResult = Omit<z.input<typeof schema>, "saveRef">;

export async function saveMathinikRound(
  input: z.input<typeof schema>
): Promise<SaveResult<MathinikUserRound>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { date, steps, startedAt, saveRef } = parsed.data;

  if (isFormattedDateInFuture(date) || isMathinikDateBeforeStart(date)) {
    return { ok: false, reason: "invalid" };
  }

  return runSave<MathinikUserRound>(async (client, playerId) => {
    const equations = checkMathinikSolution(
      new MathinikGenerator().generate({ seed: date }),
      steps
    );
    if (!equations) return { data: { status: "invalid" }, error: null };

    return client.rpc("save_mathinik_round", {
      p_user: playerId,
      p_date: date,
      p_round_id: getMathinikRoundIdFromDate(date),
      p_equations: equations.join("\n"),
      p_operation_count: equations.length,
      p_started_at: startedAt,
      p_save_ref: saveRef,
    });
  });
}
