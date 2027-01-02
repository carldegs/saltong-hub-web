/**
 * Results that haven't reached the server yet. They stay on this device, so
 * closing the page or losing the connection doesn't lose a round.
 */
const PREFIX = "pending-save:";

const keyFor = (playerId: string, game: string, round: string) =>
  `${PREFIX}${playerId}:${game}:${round}`;

export function readPendingSave<T>(
  playerId: string,
  game: string,
  round: string
): T | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(keyFor(playerId, game, round));
    return stored ? (JSON.parse(stored) as T) : null;
  } catch {
    return null;
  }
}

export function writePendingSave(
  playerId: string,
  game: string,
  round: string,
  value: unknown
) {
  try {
    window.localStorage.setItem(
      keyFor(playerId, game, round),
      JSON.stringify(value)
    );
  } catch {
    // Storage is full or blocked. The save still goes ahead without a copy.
  }
}

export function clearPendingSave(
  playerId: string,
  game: string,
  round: string
) {
  try {
    window.localStorage.removeItem(keyFor(playerId, game, round));
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
