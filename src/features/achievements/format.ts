import type { EarnedBadge } from "./progress";

export const formatCount = (value: number) => value.toLocaleString("en-US");

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "Asia/Manila",
});

/** Older rounds can prove a badge without saying when it was earned. */
export const formatEarnedDate = ({ earnedAt }: EarnedBadge) =>
  earnedAt ? dateFormat.format(new Date(earnedAt)) : null;
