"use client";

import { useEffect, useRef } from "react";

/** Runs `resume` once when it's enabled, and again when the connection returns. */
export function useResume(enabled: boolean, resume: () => void) {
  const latest = useRef(resume);
  useEffect(() => {
    latest.current = resume;
  });

  useEffect(() => {
    if (!enabled) return;
    const run = () => latest.current();
    run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [enabled]);
}
