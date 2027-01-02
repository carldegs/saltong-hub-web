/**
 * Results that haven't reached the server yet. They stay on this device, so
 * closing the page or losing the connection doesn't lose a round.
 */
const PREFIX = "pending-save:";

/** Used while the page is open when storage is full or blocked. */
const memory = new Map<string, string>();

const keyFor = (playerId: string, game: string, round: string) =>
  `${PREFIX}${playerId}:${game}:${round}`;

export function readPendingSave<T>(
  playerId: string,
  game: string,
  round: string
): T | null {
  if (typeof window === "undefined") return null;
  const key = keyFor(playerId, game, round);
  try {
    const stored = memory.get(key) ?? window.localStorage.getItem(key);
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
  const key = keyFor(playerId, game, round);
  const stored = JSON.stringify(value);
  try {
    window.localStorage.setItem(key, stored);
    memory.delete(key);
  } catch {
    memory.set(key, stored);
  }
}

export function clearPendingSave(
  playerId: string,
  game: string,
  round: string
) {
  const key = keyFor(playerId, game, round);
  memory.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
