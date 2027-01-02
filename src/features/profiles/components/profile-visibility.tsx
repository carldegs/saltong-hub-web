"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setProfileVisibility } from "../actions";
import type { ProfileVisibility as Visibility } from "../types";
import { CopyProfileLink } from "./copy-profile-link";

const OPTIONS: { value: Visibility; label: string; text: string }[] = [
  {
    value: "private",
    label: "Private",
    text: "Only you can see your profile.",
  },
  {
    value: "public",
    label: "Public",
    text: "Anyone with the link can see your profile, including your stats and achievements.",
  },
];

/** Saves as soon as a choice is made. */
export function ProfileVisibility({
  username,
  initial,
}: {
  username: string;
  initial: Visibility;
}) {
  const [saved, setSaved] = useState(initial);
  const [choice, setChoice] = useState(initial);
  const [saving, startSaving] = useTransition();

  const choose = (next: Visibility) => {
    setChoice(next);
    startSaving(async () => {
      const { ok } = await setProfileVisibility(next).catch(() => ({
        ok: false,
      }));
      if (ok) {
        setSaved(next);
        toast.success(`Your profile is now ${next}`);
      } else {
        setChoice(saved);
        toast.error("Your profile visibility didn’t change. Try again.");
      }
    });
  };

  return (
    <div>
      <fieldset disabled={saving} className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold">
          Profile visibility
        </legend>
        {OPTIONS.map(({ value, label, text }) => (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer items-start gap-3.5 rounded-xl p-4 ring-1 ring-black/12 dark:ring-white/20",
              choice === value && "ring-foreground dark:ring-foreground ring-2"
            )}
          >
            <input
              type="radio"
              name="visibility"
              value={value}
              checked={choice === value}
              onChange={() => choose(value)}
              className="accent-foreground mt-0.5 size-5 shrink-0"
            />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="text-muted-foreground block text-sm">
                {text}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {saved === "public" && (
        <CopyProfileLink
          username={username}
          label="Copy profile link"
          className="mt-3 h-12 w-full font-semibold"
        />
      )}
      <div className="text-muted-foreground mt-4 text-sm">
        Your username and picture still appear in your groups and on
        leaderboards when your profile is private.
      </div>
    </div>
  );
}
