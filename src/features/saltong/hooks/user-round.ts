import { useEffect } from "react";
import { useLocalStorage, useReadLocalStorage } from "usehooks-ts";
import { SaltongUserRound, SaltongUserRoundPrimaryKeys } from "../types";
import { useSupabaseClient } from "@/lib/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import getSaltongUserRound from "../queries/getSaltongUserRound";
import { readPendingSaltongSave, withPendingSaltongSave } from "./checked-save";
import {
  findLocalSaltongUserRound,
  upsertLocalSaltongUserRound,
} from "./local-user-round";

export function useSaltongUserRound(params: SaltongUserRoundPrimaryKeys) {
  // TODO(persistence): Consider removing direct useLocalStorage usage and instead
  // rely on @tanstack/react-query-persist-client to persist the query cache.
  // This would unify unauthenticated + authenticated flows and eliminate the
  // hydration effect + manual cache sync logic.

  const localPlayerRound = useReadLocalStorage<SaltongUserRound[]>(
    "saltong-user-rounds"
  );

  const supabase = useSupabaseClient();
  const queryClient = useQueryClient();

  // Ensure cache updates once localStorage hydrates (since initializeWithValue:false returns empty first render)
  useEffect(() => {
    if (params.userId === "unauthenticated") {
      const data = findLocalSaltongUserRound(localPlayerRound, params) ?? null;
      queryClient.setQueryData(["saltong-user-round", params], data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localPlayerRound, params.userId, params.mode, params.date]);

  return useQuery({
    queryKey: ["saltong-user-round", params],
    queryFn: async () => {
      if (params.userId === "unauthenticated") {
        return findLocalSaltongUserRound(localPlayerRound, params) ?? null;
      }

      const saved = (await getSaltongUserRound(supabase, params)).data;
      const pending = readPendingSaltongSave(
        params.userId,
        params.mode,
        params.date
      );
      return withPendingSaltongSave(saved, pending);
    },
  });
}

/** Saves a guest's round on this device. Signed-in players save through the server. */
export function useSaveGuestSaltongRound() {
  const [, setLocalPlayerRound] = useLocalStorage<SaltongUserRound[]>(
    "saltong-user-rounds",
    [],
    {
      initializeWithValue: false,
    }
  );

  return (
    round: Omit<SaltongUserRound, "userId" | "startedAt" | "updatedAt"> & {
      startedAt?: SaltongUserRound["startedAt"];
    }
  ) =>
    setLocalPlayerRound((prev) =>
      upsertLocalSaltongUserRound(prev, { ...round, userId: "unauthenticated" })
    );
}
