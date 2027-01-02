import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { silhouette } from "../badge/geometry";

/** The dark band at the top of the profile and Achievements pages. */
export function HubBanner({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="relative overflow-hidden bg-[#252827] text-white">
      {/* Badge outlines, much larger than the page. */}
      <svg
        aria-hidden
        className="absolute inset-0 hidden size-full @3xl/main:block"
        viewBox="0 0 1280 460"
        preserveAspectRatio="xMidYMin slice"
        fill="#2E3231"
      >
        <path d={silhouette("hex", 560, -150, 300)} />
        <path d={silhouette("classic", 1060, -40, 280)} />
        <path d={silhouette("mini", -90, 230, 260)} />
      </svg>
      <svg
        aria-hidden
        className="absolute top-0 right-0 @3xl/main:hidden"
        width={390}
        height={700}
        fill="#2E3231"
      >
        <path d={silhouette("hex", 230, -90, 220)} />
        <path d={silhouette("classic", -90, 480, 240)} />
      </svg>
      <div
        className={cn(
          "relative mx-auto max-w-272 px-4 @3xl/main:px-6",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}
