import Image from "next/image";
import { SCOPE_INFO } from "../games";
import type { AchievementScope } from "../types";

export function ScopeIcon({
  scope,
  size = 36,
}: {
  scope: AchievementScope;
  size?: number;
}) {
  const { icon, iconDark } = SCOPE_INFO[scope];
  const shared = { width: size, height: size };

  return iconDark ? (
    <>
      <Image alt="" {...shared} src={icon} className="shrink-0 dark:hidden" />
      <Image
        alt=""
        {...shared}
        src={iconDark}
        className="hidden shrink-0 dark:block"
      />
    </>
  ) : (
    <Image alt="" {...shared} src={icon} className="shrink-0" />
  );
}
