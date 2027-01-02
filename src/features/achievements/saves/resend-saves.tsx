"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSaltongUserStatsMutation } from "@/features/saltong/hooks/user-stats";
import { createClient } from "@/lib/supabase/client";
import { hasPendingSaves } from "./pending-saves";
import { resendPendingSaves } from "./resend-pending";
import { hideSaveFailed } from "./save-toasts";

/**
 * Sends results that didn't reach the server, from whichever page is open: when
 * the page loads, when the connection returns, and when the player comes back
 * to the tab. Does nothing when nothing is waiting.
 */
export function ResendSaves() {
  const queryClient = useQueryClient();
  const { mutate: updateStats } = useSaltongUserStatsMutation();
  const sending = useRef(false);

  useEffect(() => {
    const resend = async () => {
      if (sending.current || document.hidden || !hasPendingSaves()) return;
      sending.current = true;
      try {
        const { data } = await createClient().auth.getClaims();
        const playerId = data?.claims?.sub;
        if (!playerId) return;

        const { sent, finished } = await resendPendingSaves(playerId);
        for (const { mode, round, roundId } of finished) {
          const { isCorrect, solvedTurn, solvedLive, date } = round;
          updateStats({
            userId: playerId,
            mode,
            roundData: { isCorrect, solvedTurn, solvedLive, date, roundId },
          });
        }
        if (sent) {
          hideSaveFailed();
          toast.success("Your unsent results are now saved.");
          for (const key of [
            "saltong-user-round",
            "hex-user-round",
            "leaderboards",
          ]) {
            queryClient.invalidateQueries({ queryKey: [key] });
          }
        }
      } finally {
        sending.current = false;
      }
    };

    void resend();
    window.addEventListener("online", resend);
    document.addEventListener("visibilitychange", resend);
    return () => {
      window.removeEventListener("online", resend);
      document.removeEventListener("visibilitychange", resend);
    };
  }, [queryClient, updateStats]);

  return null;
}
