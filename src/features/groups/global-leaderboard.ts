export const GLOBAL_LEADERBOARD_INVITE_CODE = "UM4HRTQ4";
export const GLOBAL_LEADERBOARD_JOIN_PATH = `/j/${GLOBAL_LEADERBOARD_INVITE_CODE}`;

export function getGroupDisplayName(name: string, inviteCode: string | null) {
  return inviteCode === GLOBAL_LEADERBOARD_INVITE_CODE ? "Leaderboards" : name;
}
