import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./balita.module.css";

/* Real covers, saved from balitaoftheweek.com without their dates. */
const COVERS = {
  purple: { image: "/balita/cover-purple.png", ink: "#b36bff" },
  lime: { image: "/balita/cover-lime.png", ink: "#b6ff33" },
  green: { image: "/balita/cover-green.png", ink: "#1df2ae" },
};

/** A Balita of the Week magazine cover. Decoration only. */
export function BalitaCover({
  cover,
  sizes,
  eager = false,
  className,
}: {
  cover: keyof typeof COVERS;
  sizes: string;
  /** Loads the cover right away, for one at the top of a page. */
  eager?: boolean;
  className?: string;
}) {
  const { image, ink } = COVERS[cover];

  return (
    <div
      aria-hidden="true"
      className={cn("relative", styles.cover, className)}
      style={{ "--ink": ink } as CSSProperties}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
      />
    </div>
  );
}
