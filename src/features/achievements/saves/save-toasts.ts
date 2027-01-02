import { toast } from "sonner";
import type { SaveFailure } from "./types";

const TOAST_ID = "round-save";

const MESSAGES: Record<SaveFailure, string> = {
  failed: "Your result isn’t saved yet. It’s safe on this device.",
  "signed-out": "You’re signed out. Sign in again to save this result.",
  invalid: "This result couldn’t be saved.",
};

/** Stays on screen until the result is saved or the player closes it. */
export function showSaveFailed(reason: SaveFailure, retry: () => void) {
  toast.error(MESSAGES[reason], {
    id: TOAST_ID,
    duration: reason === "invalid" ? 5000 : Infinity,
    closeButton: true,
    // Results sheets block clicks on everything behind them.
    className: "pointer-events-auto",
    action:
      reason === "failed" ? { label: "Try again", onClick: retry } : undefined,
  });
}

export function showSaveConflict(
  message = "You already played this round on another device."
) {
  toast.info(message, {
    id: TOAST_ID,
    duration: 5000,
  });
}

export function hideSaveFailed() {
  toast.dismiss(TOAST_ID);
}
