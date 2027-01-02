"use client";

import { createContext, useContext, type ReactNode } from "react";

const AchievementsUiContext = createContext(false);

/** Tells a game whether to show new badges. The server reads the switch. */
export function AchievementsUiProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <AchievementsUiContext value={enabled}>{children}</AchievementsUiContext>
  );
}

export const useAchievementsUi = () => useContext(AchievementsUiContext);
