export type UnlockedAchievement = { scope: string; key: string };

export type SaveFailure =
  /** The session ended. Signing in again fixes it. */
  | "signed-out"
  /** The result can't belong to this puzzle, so trying again won't help. */
  | "invalid"
  /** Something went wrong on the way. Trying again may help. */
  | "failed";

export type SaveResult<Round> =
  | {
      ok: true;
      /** `conflict` means another device already saved a different round. */
      status: "saved" | "conflict";
      round: Round;
      unlocked: UnlockedAchievement[];
    }
  | { ok: false; reason: SaveFailure };

export class SaveError extends Error {
  constructor(readonly reason: SaveFailure) {
    super(`Round not saved: ${reason}`);
    this.name = "SaveError";
  }
}
