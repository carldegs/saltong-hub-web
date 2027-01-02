"use client";

import { getRecentUserGroups } from "@/features/groups/queries/get-group";
import { GLOBAL_LEADERBOARD_INVITE_CODE } from "@/features/groups/global-leaderboard";
import { getProfileById } from "@/features/profiles/queries/get-profile";
import {
  getAvatarOptionsFromIdentities,
  getTemporaryProfileFromClaims,
} from "@/features/profiles/utils";
import { useSupabaseClient } from "@/lib/supabase/client";
import type { DbClient } from "@/lib/supabase/client-type";
import { useQuery, type QueryClient } from "@tanstack/react-query";

const ACCOUNT_QUERY_KEY = ["account"];
const MAX_SIDEBAR_GROUPS = 3;

export async function fetchAccount(client: DbClient) {
  const { data, error } = await client.auth.getClaims();
  if (error) throw error;
  if (!data?.claims) return null;

  const { claims } = data;
  const [profileResult, recentGroups] = await Promise.all([
    getProfileById(client, claims.sub),
    // The rest of the account should still load when groups fail.
    getRecentUserGroups(client, claims.sub).catch(() => []),
  ]);
  if (profileResult.error) throw profileResult.error;

  const isTemporaryProfile = !profileResult.data;
  const { data: identities } = isTemporaryProfile
    ? await client.auth.getUserIdentities()
    : { data: null };

  return {
    userId: claims.sub,
    profile: profileResult.data ?? getTemporaryProfileFromClaims(claims),
    isTemporaryProfile,
    avatarOptions: getAvatarOptionsFromIdentities(identities?.identities ?? []),
    groups: recentGroups
      .filter((group) => group.inviteCode !== GLOBAL_LEADERBOARD_INVITE_CODE)
      .slice(0, MAX_SIDEBAR_GROUPS),
  };
}

export type Account = NonNullable<Awaited<ReturnType<typeof fetchAccount>>>;

/** The signed-in player, or null when signed out. Pending on first paint. */
export function useAccount() {
  const client = useSupabaseClient();

  return useQuery({
    queryKey: ACCOUNT_QUERY_KEY,
    queryFn: () => fetchAccount(client),
    staleTime: 5 * 60 * 1000,
  });
}

/** Call after changing a profile or group shown in the sidebar or navbar. */
export function refreshAccount(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
}

/** Clears the last player and shows placeholders until the next one loads. */
export function resetAccount(queryClient: QueryClient) {
  return queryClient.resetQueries({ queryKey: ACCOUNT_QUERY_KEY });
}

export function clearAccount(queryClient: QueryClient) {
  void queryClient.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
  queryClient.setQueryData(ACCOUNT_QUERY_KEY, null);
}

export function getLoadedAccount(queryClient: QueryClient) {
  return queryClient.getQueryData<Account | null>(ACCOUNT_QUERY_KEY);
}
