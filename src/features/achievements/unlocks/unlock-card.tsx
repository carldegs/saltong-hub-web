"use client";

import { ChevronRightIcon, Share2Icon } from "lucide-react";
import Link from "next/link";
import { useModalStore } from "@/providers/modal/modal-provider";
import { AchievementBadge } from "../badge/achievement-badge";
import { SCOPE_INFO } from "../games";
import { ShareDialog } from "../share/share-dialog";
import type { Achievement } from "../types";
import { Celebration, getUnlockColors } from "./celebration";
import styles from "./unlock.module.css";

const SHOWN = 3;

function SeeAllLink({ color }: { color: string }) {
  const setOpenModal = useModalStore((state) => state.setOpenModal);
  const onOpenChange = useModalStore((state) => state.onOpenChange);

  return (
    <Link
      href="/achievements"
      prefetch={false}
      onClick={() => {
        // Hex uses one of these for its results, and the other games the other.
        setOpenModal(null);
        onOpenChange(false);
      }}
      className="inline-flex h-11 items-center gap-0.5 text-[15px] font-bold"
      style={{ color }}
    >
      See all
      <ChevronRightIcon aria-hidden className="size-4.25" />
    </Link>
  );
}

function ShareButton({
  achievements,
  background,
  color,
}: {
  achievements: Achievement[];
  background: string;
  color: string;
}) {
  return (
    <ShareDialog achievements={achievements} source="results">
      <button
        type="button"
        className="group inline-flex h-11 cursor-pointer items-center outline-none"
      >
        <span
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-bold ring-white group-focus-visible:ring-2"
          style={{ background, color }}
        >
          <Share2Icon aria-hidden className="size-4" />
          Share
        </span>
      </button>
    </ShareDialog>
  );
}

function SingleUnlock({ achievement }: { achievement: Achievement }) {
  const { scope, name, description } = achievement;
  const { dark, bright, pale } = getUnlockColors(scope);

  return (
    <section
      role="status"
      className="dark relative overflow-hidden rounded-xl text-white"
      style={{ background: dark }}
    >
      <Celebration
        layout="single"
        scope={scope}
        rayColor={`color-mix(in srgb, ${bright} 16%, ${dark})`}
      />
      <div className="relative flex min-h-39 items-center gap-4 px-4 py-3">
        <span className={styles.badge}>
          <AchievementBadge achievement={achievement} size={108} />
        </span>
        <div className="min-w-0 pt-2.5">
          <div className="text-sm font-semibold" style={{ color: pale }}>
            Achievement unlocked
          </div>
          <h2 className="pb-0 text-[25px] leading-tight font-extrabold tracking-tight text-balance">
            {name}
          </h2>
          <div className="mt-1 text-sm leading-snug" style={{ color: pale }}>
            {description}
          </div>
          <div className="mt-1 flex items-center gap-4">
            <ShareButton
              achievements={[achievement]}
              background={bright}
              color={dark}
            />
            <SeeAllLink color={bright} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ManyUnlocks({ achievements }: { achievements: Achievement[] }) {
  const more = achievements.length - SHOWN;
  const { dark, bright, pale } = getUnlockColors("hub");

  return (
    <section
      role="status"
      className="dark relative overflow-hidden rounded-xl text-white"
      style={{ background: dark }}
    >
      <Celebration layout="many" scope="hub" rayColor="#323735" />
      <div className="relative px-4 pt-2 pb-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="pb-0 text-[19px] font-extrabold tracking-tight">
            {achievements.length} unlocked
          </h2>
          <div className="flex items-center gap-3.5">
            <SeeAllLink color={bright} />
            <ShareButton
              achievements={achievements}
              background={bright}
              color={dark}
            />
          </div>
        </div>
        <ul className="flex gap-1">
          {achievements.slice(0, SHOWN).map((achievement, index) => (
            <li
              key={achievement.id}
              className="flex min-w-0 flex-1 flex-col items-center text-center"
            >
              <span
                className={styles.badge}
                style={{ animationDelay: `${index * 140}ms` }}
              >
                <AchievementBadge achievement={achievement} size={84} />
              </span>
              <span className="mt-1.5 text-sm leading-tight font-bold text-balance">
                {achievement.name}
              </span>
              <span className="mt-0.5 text-sm" style={{ color: pale }}>
                {SCOPE_INFO[achievement.scope].shortName}
              </span>
            </li>
          ))}
        </ul>
        {more > 0 && (
          <div
            className="mt-3 text-center text-sm font-semibold"
            style={{ color: pale }}
          >
            +{more} more
          </div>
        )}
      </div>
    </section>
  );
}

/** Shows the badges a result just earned. */
export function UnlockCard({ achievements }: { achievements: Achievement[] }) {
  if (!achievements.length) return null;
  return achievements.length === 1 ? (
    <SingleUnlock achievement={achievements[0]} />
  ) : (
    <ManyUnlocks achievements={achievements} />
  );
}
