import { saveHexRound } from "@/features/hex/actions";
import {
  readPendingHexSaves,
  removePendingHexSave,
} from "@/features/hex/hooks/checked-save";
import {
  saveMathinikRound,
  type MathinikResult,
} from "@/features/mathinik/actions";
import { saveSaltongRound } from "@/features/saltong/actions";
import type { PendingSaltongSave } from "@/features/saltong/hooks/checked-save";
import type { SaltongMode, SaltongUserRound } from "@/features/saltong/types";
import { saveSudokuRound, type SudokuResult } from "@/features/sudoku/actions";
import {
  clearPendingSave,
  listPendingSaves,
  readPendingSave,
} from "./pending-saves";
import type { SaveResult } from "./types";

/** A word game round that the server now has, for updating the player's stats. */
export type ResentWordRound = {
  mode: SaltongMode;
  round: SaltongUserRound;
  roundId?: number;
};

/**
 * Sends everything this player has waiting on this device. Sending something
 * that already arrived is safe, because the server keeps the first one. Stops
 * when the server can't be reached, and leaves the rest for the next try.
 */
export async function resendPendingSaves(playerId: string) {
  const finished: ResentWordRound[] = [];
  let sent = 0;

  /** Sends one save. Returns its result only if nothing else sent it first. */
  async function send<T extends { saveRef: string }, Round>(
    game: string,
    round: string,
    save: (pending: T) => Promise<SaveResult<Round>>
  ) {
    const pending = readPendingSave<T>(playerId, game, round);
    if (!pending) return;
    const result = await save(pending);
    if (!result.ok && result.reason !== "invalid") throw result.reason;
    if (
      readPendingSave<T>(playerId, game, round)?.saveRef !== pending.saveRef
    ) {
      return;
    }
    clearPendingSave(playerId, game, round);
    if (!result.ok || result.status !== "saved") return;
    sent += 1;
    return { pending, round: result.round };
  }

  try {
    for (const { game, round } of listPendingSaves(playerId)) {
      if (game === "hex") {
        let next;
        while ((next = readPendingHexSaves(playerId, round)[0])) {
          const { saveRef, word } = next;
          const result = await saveHexRound({ date: round, word, saveRef });
          if (!result.ok && result.reason !== "invalid") throw result.reason;
          removePendingHexSave(playerId, round, saveRef);
          if (result.ok && result.status === "saved") sent += 1;
        }
      } else if (game === "sudoku") {
        await send<{ saveRef: string; result: SudokuResult }, unknown>(
          game,
          round,
          ({ saveRef, result }) => saveSudokuRound({ ...result, saveRef })
        );
      } else if (game === "mathinik") {
        await send<{ saveRef: string; result: MathinikResult }, unknown>(
          game,
          round,
          ({ saveRef, result }) => saveMathinikRound({ ...result, saveRef })
        );
      } else {
        const mode = game as SaltongMode;
        const saved = await send<PendingSaltongSave, SaltongUserRound>(
          mode,
          round,
          (pending) =>
            saveSaltongRound({
              mode,
              date: round,
              grid: pending.round.grid ?? "",
              saveRef: pending.saveRef,
            })
        );
        if (saved?.pending.round.endedAt) {
          finished.push({
            mode,
            round: saved.round,
            roundId: saved.pending.roundId,
          });
        }
      }
    }
  } catch {
    // Offline, signed out, or a server problem. What's left stays waiting.
  }

  return { sent, finished };
}
