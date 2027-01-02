"use client";

import { useSupabaseClient } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { RECENT_GROUPS_COUNT_KEY, setSessionHint } from "./session-hint";
import {
  clearAccount,
  getLoadedAccount,
  refreshAccount,
  resetAccount,
  useAccount,
} from "./use-account";

/** Keeps the browser's account data in step with sign-in and sign-out. */
export function AccountSync() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const { data: account } = useAccount();
  const groupsCount = account?.groups.length;

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((event, session) => {
      // Supabase holds a lock during this callback, so query it afterwards.
      setTimeout(() => {
        if (event === "SIGNED_OUT") {
          setSessionHint(false);
          localStorage.removeItem(RECENT_GROUPS_COUNT_KEY);
          clearAccount(queryClient);
        } else if (event === "USER_UPDATED") {
          void refreshAccount(queryClient);
        } else if (event === "SIGNED_IN") {
          // Also fires when the tab regains focus, with the same player.
          const loaded = getLoadedAccount(queryClient);
          if (loaded !== undefined && loaded?.userId !== session?.user.id) {
            setSessionHint(true);
            void resetAccount(queryClient);
          }
        }
      }, 0);
    });

    return () => data.subscription.unsubscribe();
  }, [client, queryClient]);

  useEffect(() => {
    if (groupsCount !== undefined) {
      localStorage.setItem(RECENT_GROUPS_COUNT_KEY, String(groupsCount));
    }
  }, [groupsCount]);

  return null;
}
