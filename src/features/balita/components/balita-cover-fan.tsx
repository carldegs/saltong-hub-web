"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BalitaCover } from "./balita-cover";
import styles from "./balita.module.css";

const SIZES = "170px";
/** The longest the stack waits for its covers to load. */
const LOAD_WAIT_MS = 2000;

/** Three covers that start as a stack and fan out once, when scrolled to. */
export function BalitaCoverFan({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(true);

  useEffect(() => {
    const fan = ref.current;
    if (!fan) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        const loaded = Promise.allSettled(
          Array.from(fan.querySelectorAll("img"), (img) => img.decode())
        );
        const waited = new Promise((resolve) => {
          timer = setTimeout(resolve, LOAD_WAIT_MS);
        });
        void Promise.race([loaded, waited]).then(() => {
          if (cancelled) return;
          clearTimeout(timer);
          // A beat to see the stack before it opens.
          timer = setTimeout(() => setStacked(false), 350);
        });
      },
      { threshold: 0.9 }
    );
    observer.observe(fan);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={ref} data-stacked={stacked} className={cn(styles.fan, className)}>
      <BalitaCover cover="purple" sizes={SIZES} className={styles.left} />
      <BalitaCover cover="green" sizes={SIZES} className={styles.right} />
      <BalitaCover cover="lime" sizes={SIZES} className={styles.front} />
    </div>
  );
}
