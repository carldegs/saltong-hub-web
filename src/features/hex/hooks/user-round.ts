import { useEffect } from "react";
import { useLocalStorage, useReadLocalStorage } from "usehooks-ts";
import {
  HexUserRound,
  HexUserRoundPrimaryKeys,
  TransformedHexUserRound,
} from "../types";
import { useSupabaseClient } from "@/lib/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { readPendingHexSaves, withPendingHexSaves } from "./checked-save";
import getHexUserRound from "../queries/getHexUserRound";

export function useHexUserRound(params: HexUserRoundPrimaryKeys) {
  // TODO(persistence): Consider removing direct useLocalStorage usage and instead
  // rely on @tanstack/react-query-persist-client to persist the query cache.
  // This would unify unauthenticated + authenticated flows and eliminate the
  // hydration effect + manual cache sync logic.

  const localPlayerRound =
    useReadLocalStorage<HexUserRound[]>("hex-user-rounds");

  const supabase = useSupabaseClient();
  const queryClient = useQueryClient();

  // Ensure cache updates once localStorage hydrates (since initializeWithValue:false returns empty first render)
  useEffect(() => {
    if (params.userId === "unauthenticated") {
      const data =
        localPlayerRound?.find(
          (round) =>
            round.userId === params.userId && round.date === params.date
        ) ?? null;
      queryClient.setQueryData(["hex-user-round", params], data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localPlayerRound, params.userId, params.date]);

  return useQuery({
    queryKey: ["hex-user-round", params],
    queryFn: async () => {
      if (params.userId === "unauthenticated") {
        const data =
          localPlayerRound?.find(
            (round) =>
              round.userId === params.userId && round.date === params.date
          ) ?? null;
        return data;
      }

      const saved = (await getHexUserRound(supabase, params)).data;
      return withPendingHexSaves(
        saved,
        params,
        readPendingHexSaves(params.userId, params.date)
      );
    },
    select: (data) => {
      if (!data) return null;

      const d = data as HexUserRound;

      return {
        ...d,
        guessedWords: d.guessedWords
          ? d.guessedWords.split(",")
          : ([] as string[]),
      } satisfies TransformedHexUserRound;
    },
  });
}

/** Saves a guest's round on this device. Signed-in players save through the server. */
export function useSaveGuestHexRound() {
  const [, setLocalPlayerRound] = useLocalStorage<HexUserRound[]>(
    "hex-user-rounds",
    [],
    {
      initializeWithValue: false,
    }
  );

  return (
    params: Omit<HexUserRound, "userId" | "startedAt" | "updatedAt"> & {
      startedAt?: HexUserRound["startedAt"];
    }
  ) =>
    setLocalPlayerRound((prev) => {
      const userId = "unauthenticated";
      const existingIndex = prev.findIndex(
        (round) => round.userId === userId && round.date === params.date
      );
      const round = {
        ...params,
        userId,
        startedAt: params.startedAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (existingIndex === -1) return [...prev, round];
      return prev.map((saved, index) =>
        index === existingIndex ? { ...saved, ...round } : saved
      );
    });
}
