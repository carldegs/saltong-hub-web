import Link from "next/link";
import { cn } from "@/lib/utils";
import { AchievementBadge } from "../badge/achievement-badge";
import { TIER_COLORS } from "../badge/colors";
import { silhouette } from "../badge/geometry";
import { SCOPE_INFO } from "../games";
import type { Sweep, SweepStep } from "../progress";

const STATUS_LABELS = {
  done: "Done",
  open: "Play",
  lost: "Missed",
  waiting: "Done earlier",
};

function StepTile({ step, canPlay }: { step: SweepStep; canPlay: boolean }) {
  const { scope, label, status } = step;
  const color = scope === "hub" ? "#FFFFFF" : TIER_COLORS[scope][3];
  const open = status === "open";

  const content = (
    <>
      <svg
        aria-hidden
        viewBox="0 0 64 64"
        className="size-14 overflow-visible @3xl/main:size-16"
      >
        <path
          d={silhouette(scope, 4, 4, 56)}
          fill={status === "done" ? color : "#3E4441"}
        />
        {open ? (
          <path
            d="M26.5 22.5v19l15.5-9.5z"
            fill={color}
            stroke={color}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={
              status === "lost"
                ? "M25 25l14 14M39 25L25 39"
                : "M22 33l7 7 14-15"
            }
            fill="none"
            stroke={status === "done" ? "#111413" : "#B9BFBC"}
            strokeWidth={5.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span>
        {label}
        <span className="block">
          {open && !canPlay ? "To do" : STATUS_LABELS[status]}
        </span>
      </span>
    </>
  );
  const className =
    "flex w-18 flex-col items-center gap-1.5 text-center text-sm leading-tight text-[#B9BFBC]";

  return open && canPlay ? (
    <Link
      prefetch={false}
      href={SCOPE_INFO[scope].playPath}
      className={cn(className, "font-bold text-white")}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

function getStatus({ steps }: Sweep) {
  const left = steps.filter((step) => step.status === "open").length;
  if (steps.some((step) => step.status === "lost")) return "Missed today";
  if (steps.some((step) => step.status === "waiting")) return "Next Hex round";
  return left ? `${left} left today` : "Done today";
}

/** Says what today's sweep counts toward. */
function SweepGoal({ sweep, canPlay }: { sweep: Sweep; canPlay: boolean }) {
  const { steps, badge, countToday } = sweep;
  const strong = (text: string) => <b className="text-white">{text}</b>;
  const has = (status: SweepStep["status"]) =>
    steps.some((step) => step.status === status);

  if (has("lost")) return <>New rounds open at midnight, Manila time.</>;
  if (has("waiting")) {
    return (
      <>
        {canPlay
          ? "You finished this Hex round on another day."
          : "This Hex round was finished on another day."}{" "}
        The next one counts.
      </>
    );
  }
  const all = steps.length === 3 ? "all three" : "all four";
  if (badge.threshold === 1) {
    return (
      <>
        Finish {all} today for {strong("your first one")}
      </>
    );
  }
  if (badge.metric === "saltong_sweep_streak") {
    return countToday > badge.threshold ? (
      <>{strong(`${countToday.toLocaleString("en-US")} days`)} in a row</>
    ) : (
      <>
        {strong(`Day ${countToday} of ${badge.threshold}`)} for the{" "}
        {badge.threshold}-Day Streak badge
      </>
    );
  }
  return countToday > badge.threshold ? (
    <>{strong(`Sweep ${countToday}`)}</>
  ) : (
    <>
      {strong(`Sweep ${countToday} of ${badge.threshold}`)} for the {badge.name}{" "}
      badge
    </>
  );
}

/** One of today's two sweeps, with what's done and what's left. */
export function SweepCard({
  sweep,
  canPlay,
}: {
  sweep: Sweep;
  /** Off when looking at someone else's page. */
  canPlay: boolean;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-[#303533] p-4 @3xl/main:px-6 @3xl/main:py-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">{sweep.title}</h2>
        <span className="text-[15px] whitespace-nowrap text-[#B9BFBC]">
          {getStatus(sweep)}
        </span>
      </div>
      <div className="flex justify-between @3xl/main:justify-around">
        {sweep.steps.map((step) => (
          <StepTile key={step.label} step={step} canPlay={canPlay} />
        ))}
      </div>
      <div className="dark mt-auto flex items-center gap-3 border-t border-[#4A514E] pt-3.5 text-[15px] leading-snug text-[#B9BFBC]">
        <AchievementBadge achievement={sweep.badge} size={44} />
        <span>
          <SweepGoal sweep={sweep} canPlay={canPlay} />
        </span>
      </div>
    </section>
  );
}
