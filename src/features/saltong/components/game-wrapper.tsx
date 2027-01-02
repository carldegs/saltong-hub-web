"use client";

import { useEffect, useMemo, useState } from "react";
import { useEventListener, useIsMounted } from "usehooks-ts";
import Keyboard from "./keyboard";
import SaltongGrid from "./saltong-grid";
import {
  LetterStatus,
  SaltongMode,
  SaltongRound,
  SaltongUserRound,
} from "../types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useModalStore } from "@/providers/modal/modal-provider";
import { useDictionary } from "@/features/dictionary/hooks";
import { getLetterStatusGrid } from "../utils/getLetterStatusGrid";
import { sendEvent } from "@/lib/analytics";
import {
  useSaltongUserRound,
  useSaltongUserRoundMutation,
} from "../hooks/user-round";
import { useCheckedSaltongSave } from "../hooks/checked-save";
import { useSaltongUserStatsMutation } from "../hooks/user-stats";
import ResultsDialog, { RESULTS_MODAL_ID } from "./results";
import { useJoinGroup } from "@/features/groups/hooks/use-join-group";

const AUTO_JOIN_SOLVERS_ENABLED =
  process.env.NEXT_PUBLIC_AUTO_JOIN_SALTONG_SOLVERS_ENABLED === "true";
const AUTO_JOIN_SOLVERS_GROUP_ID =
  process.env.NEXT_PUBLIC_AUTO_JOIN_SALTONG_SOLVERS_GROUP_ID;
const AUTO_JOIN_SOLVERS_INVITE_CODE =
  process.env.NEXT_PUBLIC_AUTO_JOIN_SALTONG_SOLVERS_INVITE_CODE;

export default function GameWrapper({
  maxTries,
  wordLen,
  roundData,
  isLive = false,
  userId,
  checkedSaves = false,
}: {
  maxTries: number;
  wordLen: number;
  roundData: SaltongRound;
  isLive?: boolean;
  userId?: string;
  /** Saves go through the server, which checks them and awards badges. */
  checkedSaves?: boolean;
}) {
  const { dict, isLoading: isFetchingDict } = useDictionary(wordLen);
  const { data: userRound } = useSaltongUserRound({
    mode: roundData.mode as SaltongMode,
    date: roundData.date,
    userId: userId ?? "unauthenticated",
  });

  const { mutate: setAnswer } = useSaltongUserRoundMutation();
  const { mutate: setStats } = useSaltongUserStatsMutation();
  const { mutate: joinSolverGroup } = useJoinGroup();
  const savesOnServer = checkedSaves && !!userId;
  const saveRound = useCheckedSaltongSave({
    enabled: savesOnServer,
    userId: userId ?? "unauthenticated",
    mode: roundData.mode as SaltongMode,
    date: roundData.date,
    roundId: roundData.roundId,
    onRoundFinished: (round) => updateStats(round),
  });

  function updateStats(
    round: Pick<SaltongUserRound, "isCorrect" | "solvedTurn" | "solvedLive">
  ) {
    setStats({
      userId: userId ?? "unauthenticated",
      mode: roundData.mode as SaltongMode,
      roundData: {
        isCorrect: round.isCorrect,
        solvedTurn: round.solvedTurn,
        solvedLive: round.solvedLive,
        date: roundData.date,
        roundId: roundData.roundId,
      },
    });
  }

  const setOpenModal = useModalStore((state) => state.setOpenModal);

  const userRoundGrid = useMemo(() => userRound?.grid ?? "", [userRound?.grid]);

  const [inputData, setInputData] = useState<string>("");
  const isMounted = useIsMounted();

  const status = useMemo(
    () =>
      getLetterStatusGrid({
        gridStr: userRoundGrid,
        word: roundData.word,
        wordLen,
      }),
    [userRoundGrid, roundData.word, wordLen]
  );

  const keyboardStatus = useMemo(() => {
    const res: Record<string, string> = {};
    userRoundGrid.split("").forEach((letter, i) => {
      const currentStatus = res?.[letter];
      const newStatus = status[i];

      // Priority: Correct > Partial > Incorrect
      if (currentStatus === LetterStatus.Correct) {
        return;
      } else if (
        currentStatus === LetterStatus.Partial &&
        newStatus !== LetterStatus.Correct
      ) {
        return;
      }

      res[letter] = newStatus;
    });

    return res;
  }, [userRoundGrid, status]);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isFetchingDict) {
      const loadingToast = toast.loading("Loading dictionary...");

      return () => {
        toast.dismiss(loadingToast);
      };
    }
  }, [isFetchingDict]);

  function onKeyDown(e: KeyboardEvent | { key: string }) {
    if (userRound?.endedAt || isLoading || isFetchingDict) {
      return;
    }

    if (e.key === "Enter") {
      if (inputData.length !== wordLen) {
        toast.error("Not enough letters!", {
          position: "top-center",
          duration: 2000,
        });
        return;
      }

      const isCurrAnswerCorrect = inputData === roundData.word;
      const isTriesExceeded =
        (userRoundGrid + inputData).length / wordLen >= maxTries;

      const isValidWord = dict.includes(inputData);

      if (!isValidWord) {
        toast.error("Word not found!", {
          position: "top-center",
          duration: 2000,
        });
        setIsLoading(false);
        return;
      }

      if (isCurrAnswerCorrect || isTriesExceeded) {
        setTimeout(() => {
          setOpenModal(RESULTS_MODAL_ID);
        }, 500);
      }

      const grid = userRoundGrid + inputData;
      const answerData = {
        grid,
        startedAt: userRound?.startedAt || new Date().toISOString(),
        endedAt:
          isCurrAnswerCorrect || isTriesExceeded
            ? new Date().toISOString()
            : null,
        answer: isCurrAnswerCorrect || isTriesExceeded ? roundData.word : "",
        isCorrect: isCurrAnswerCorrect,
        solvedLive: isCurrAnswerCorrect && isLive,
        solvedTurn: isCurrAnswerCorrect ? grid.length / wordLen : null,
        userId: userId ?? "unauthenticated",
        mode: roundData.mode as SaltongMode,
        date: roundData.date,
      };
      if (savesOnServer) {
        saveRound({ ...answerData, updatedAt: new Date().toISOString() });
      } else {
        setAnswer(answerData);
      }

      if (
        isCurrAnswerCorrect &&
        userId &&
        userId !== "unauthenticated" &&
        AUTO_JOIN_SOLVERS_ENABLED &&
        AUTO_JOIN_SOLVERS_GROUP_ID &&
        AUTO_JOIN_SOLVERS_INVITE_CODE
      ) {
        joinSolverGroup(
          {
            groupId: AUTO_JOIN_SOLVERS_GROUP_ID,
            inviteCode: AUTO_JOIN_SOLVERS_INVITE_CODE,
          },
          {
            onError: () => {
              // Auto-join is best-effort and should not interrupt gameplay.
            },
          }
        );
      }

      // Update stats when the round ends. The server save does this itself once
      // the result is accepted.
      if (!savesOnServer && (isCurrAnswerCorrect || isTriesExceeded)) {
        updateStats(answerData);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { word, ...data } = roundData;
      sendEvent("send_answer", {
        ...data,
        isCorrect: isCurrAnswerCorrect,
        isLive,
        answer: inputData,
      });

      setInputData("");
      setIsLoading(false);
      return;
    }

    if (e.key === "Backspace") {
      setInputData((prev) => prev.slice(0, -1));
      return;
    }

    if (
      e.key.length === 1 &&
      e.key.match(/[a-z]/i) &&
      inputData.length < wordLen
    ) {
      setInputData((prev) => prev + e.key.toLowerCase());
    }

    if (e.key === "Escape") {
      setInputData("");
    }
  }

  useEventListener("keydown", onKeyDown);

  return (
    <>
      <main className="my-6 flex h-full grow flex-col items-center justify-center gap-8">
        {userRound?.answer && (
          <a
            href={`https://tagalog.pinoydictionary.com/search?q=${userRound.answer}`}
            target="_blank"
          >
            <div
              className={cn(
                {
                  "bg-green-700 text-green-200": userRound?.isCorrect,
                  "bg-teal-700 text-teal-200": !userRound?.isCorrect,
                  "opacity-0": !userRound?.endedAt,
                },
                "rounded-md px-4 py-2"
              )}
            >
              <p className="text-2xl font-black tracking-widest">
                {userRound.answer?.toUpperCase() ?? "??????"}
              </p>
            </div>
          </a>
        )}
        <SaltongGrid
          maxTries={maxTries}
          wordLen={wordLen}
          grid={userRoundGrid}
          status={status}
          inputData={inputData}
          disabled={!!userRound?.endedAt}
          isLoading={!isMounted()}
        />
      </main>
      {!userRound?.endedAt && (
        <Keyboard
          status={keyboardStatus}
          onKeyClick={onKeyDown}
          disabled={!isMounted()}
        />
      )}
      {userRound?.endedAt && (
        <ResultsDialog roundData={roundData} userId={userId} />
      )}
    </>
  );
}
