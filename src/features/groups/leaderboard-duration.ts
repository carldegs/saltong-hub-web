export function leaderboardDurationSeconds(
  startedAt: string | null,
  endedAt: string | null
): number | null {
  if (!startedAt || !endedAt) return null;
  const milliseconds = Date.parse(endedAt) - Date.parse(startedAt);
  return Number.isFinite(milliseconds) && milliseconds >= 0
    ? Math.floor(milliseconds / 1000)
    : null;
}

export function formatLeaderboardDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const paddedSeconds = String(remainingSeconds).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

export function sortLeaderboardBySolveTime<
  T extends {
    solvedTurn: number | null;
    startedAt: string | null;
    endedAt: string | null;
  },
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.solvedTurn == null || b.solvedTurn == null) {
      if (a.solvedTurn == null && b.solvedTurn == null) return 0;
      return a.solvedTurn == null ? 1 : -1;
    }
    if (a.solvedTurn !== b.solvedTurn) return a.solvedTurn - b.solvedTurn;
    const aSeconds = leaderboardDurationSeconds(a.startedAt, a.endedAt);
    const bSeconds = leaderboardDurationSeconds(b.startedAt, b.endedAt);
    if (aSeconds == null && bSeconds == null) return 0;
    if (aSeconds == null) return 1;
    if (bSeconds == null) return -1;
    return aSeconds - bSeconds;
  });
}
