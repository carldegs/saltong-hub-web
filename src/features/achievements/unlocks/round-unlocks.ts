import { useSyncExternalStore } from "react";
import type { SaveFailure, UnlockedAchievement } from "../saves/types";

export type RoundUnlocks = {
  status: "saving" | "saved" | "failed";
  /** Every badge this round earned while the page was open. */
  unlocked: UnlockedAchievement[];
  failure?: { reason: SaveFailure; retry: () => void };
};

/**
 * What happened to each round's save, so its results can show new badges. Saves
 * write here and results read it, wherever they are on the page.
 */
const rounds = new Map<string, RoundUnlocks>();
const listeners = new Set<() => void>();

const keyFor = (userId: string, game: string, round: string) =>
  `${userId}:${game}:${round}`;

/** Returns functions that record what happens to one round. */
export function trackRound(userId: string, game: string, round: string) {
  const key = keyFor(userId, game, round);
  const update = (change: Omit<RoundUnlocks, "unlocked">) => {
    rounds.set(key, { unlocked: rounds.get(key)?.unlocked ?? [], ...change });
    listeners.forEach((listener) => listener());
  };

  return {
    saving: () => update({ status: "saving" }),
    failed: (reason: SaveFailure, retry: () => void) =>
      update({ status: "failed", failure: { reason, retry } }),
    /** Returns only the badges that weren't recorded before. */
    saved: (unlocked: UnlockedAchievement[]) => {
      const known = rounds.get(key)?.unlocked ?? [];
      const added = unlocked.filter(
        (item) =>
          !known.some(
            (other) => other.scope === item.scope && other.key === item.key
          )
      );
      rounds.set(key, { status: "saved", unlocked: [...known, ...added] });
      listeners.forEach((listener) => listener());
      return added;
    },
  };
}

export const readRoundUnlocks = (userId: string, game: string, round: string) =>
  rounds.get(keyFor(userId, game, round));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useRoundUnlocks(userId: string, game: string, round: string) {
  return useSyncExternalStore(
    subscribe,
    () => readRoundUnlocks(userId, game, round),
    () => undefined
  );
}
