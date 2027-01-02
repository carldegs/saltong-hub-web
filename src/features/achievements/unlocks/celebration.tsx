import type { CSSProperties } from "react";
import { HUB_DARK, HUB_EDGE, TIER_COLORS } from "../badge/colors";
import { silhouette } from "../badge/geometry";
import type { AchievementScope } from "../types";
import styles from "./unlock.module.css";

/** The dark background, bright accent, and pale text for one game. */
export function getUnlockColors(scope: AchievementScope) {
  if (scope === "hub") {
    return { dark: HUB_DARK, bright: "#FAFAFA", pale: "#C9CFCC" };
  }
  const ramp = TIER_COLORS[scope];
  return { dark: ramp[0], bright: ramp[3], pale: ramp[4] };
}

/** Where each piece of confetti lands: x, y, size, and turn. */
type Bit = [x: number, y: number, size: number, turn: number];

const LAYOUTS: Record<
  "single" | "many" | "toast" | "imageSingle" | "imageMany",
  { width: number; height: number; center: [number, number]; bits: Bit[] }
> = {
  single: {
    width: 358,
    height: 156,
    center: [70, 78],
    bits: [
      [14, 18, 10, -18],
      [40, 10, 7, 30],
      [112, 12, 8, 12],
      [129, 24, 6, 40],
      [12, 104, 8, 42],
      [28, 142, 9, -14],
      [112, 146, 7, 30],
      [334, 18, 11, 24],
      [306, 10, 7, -30],
      [345, 58, 7, 10],
      [262, 14, 7, 50],
      [340, 138, 10, -22],
      [300, 146, 7, 20],
      [129, 128, 6, -35],
    ],
  },
  many: {
    width: 358,
    height: 212,
    center: [179, 108],
    bits: [
      [10, 52, 8, -18],
      [8, 110, 7, 30],
      [118, 58, 7, 12],
      [122, 128, 7, 40],
      [238, 56, 8, 42],
      [236, 126, 7, -14],
      [350, 60, 8, 30],
      [349, 122, 9, 24],
      [60, 50, 6, -30],
      [180, 50, 6, 10],
      [300, 50, 6, 50],
      [14, 184, 8, -22],
      [344, 186, 8, 20],
      [180, 196, 6, -35],
    ],
  },
  toast: {
    width: 366,
    height: 96,
    center: [52, 48],
    bits: [
      [9, 16, 11, -18],
      [30, 5, 6, 30],
      [97, 9, 9, 12],
      [6, 70, 6, 40],
      [20, 90, 9, 15],
      [95, 85, 10, 42],
      [138, 11, 6, -14],
      [186, 5, 9, 30],
      [251, 12, 7, 24],
      [292, 5, 10, -30],
      [127, 92, 8, 10],
      [236, 90, 10, -22],
      [290, 80, 7, 20],
      [349, 10, 8, 15],
      [352, 87, 10, -35],
    ],
  },
  imageSingle: {
    width: 400,
    height: 500,
    center: [200, 186],
    bits: [
      [38, 64, 17, -18],
      [92, 30, 11, 30],
      [176, 22, 9, 12],
      [262, 40, 13, 40],
      [338, 24, 10, 42],
      [368, 92, 18, -14],
      [20, 150, 11, 30],
      [384, 176, 10, 24],
      [52, 214, 13, -30],
      [350, 246, 14, 10],
      [24, 286, 9, 50],
      [382, 318, 11, -22],
      [84, 120, 9, 20],
      [318, 128, 9, -35],
      [30, 420, 13, 15],
      [372, 404, 14, 35],
      [110, 470, 9, 10],
      [300, 476, 10, -20],
    ],
  },
  imageMany: {
    width: 400,
    height: 500,
    center: [200, 210],
    bits: [
      [38, 64, 17, -18],
      [92, 30, 11, 30],
      [176, 22, 9, 12],
      [262, 40, 13, 40],
      [338, 24, 10, 42],
      [368, 92, 18, -14],
      [16, 140, 11, 30],
      [386, 166, 10, 24],
      [60, 104, 9, -30],
      [300, 92, 9, 10],
      [14, 300, 9, 50],
      [388, 330, 9, -22],
      [40, 400, 12, 20],
      [356, 396, 13, -35],
      [96, 440, 10, 15],
      [300, 444, 12, 35],
      [110, 470, 9, 10],
      [200, 404, 9, -20],
    ],
  },
};

const RAY_LENGTH = 460;
const AMBER = "#F59E0B";

type CelebrationProps = {
  layout: keyof typeof LAYOUTS;
  /** The Hub mixes every game's shape and color. */
  scope: AchievementScope;
  rayColor: string;
};

/** Rays and a burst of confetti cut in the game's own shape. */
export function CelebrationShapes({
  layout,
  scope,
  rayColor,
  still = false,
}: CelebrationProps & { still?: boolean }) {
  const { center, bits } = LAYOUTS[layout];
  const [centerX, centerY] = center;
  const { bright, pale } = getUnlockColors(scope);
  const shapes: AchievementScope[] =
    scope === "hub" ? ["classic", "mini", "max", "hex"] : [scope];
  const colors =
    scope === "hub" ? [...HUB_EDGE, AMBER] : [bright, pale, AMBER, "#FFFFFF"];

  const rays = Array.from({ length: 12 }, (_, index) => {
    const edge = (degrees: number) => {
      const angle = (degrees * Math.PI) / 180;
      return `${(centerX + RAY_LENGTH * Math.cos(angle)).toFixed(1)} ${(centerY + RAY_LENGTH * Math.sin(angle)).toFixed(1)}`;
    };
    return `M${centerX} ${centerY}L${edge(index * 30 - 7)}L${edge(index * 30 + 7)}Z`;
  }).join("");

  return (
    <>
      <path
        d={rays}
        className={still ? undefined : styles.rays}
        style={{
          fill: rayColor,
          transformOrigin: `${centerX}px ${centerY}px`,
        }}
      />
      {bits.map(([x, y, size, turn], index) => (
        <g
          key={index}
          className={still ? undefined : styles.bit}
          style={
            {
              "--from-x": `${centerX - x}px`,
              "--from-y": `${centerY - y}px`,
              animationDelay: `${(index % 5) * 40}ms`,
            } as CSSProperties
          }
        >
          <path
            transform={`rotate(${turn} ${x} ${y})`}
            d={silhouette(
              shapes[index % shapes.length],
              x - size / 2,
              y - size / 2,
              size
            )}
            fill={colors[index % colors.length]}
          />
        </g>
      ))}
    </>
  );
}

/** Fills its parent with the animated shapes. */
export function Celebration(props: CelebrationProps) {
  const { width, height } = LAYOUTS[props.layout];

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <CelebrationShapes {...props} />
    </svg>
  );
}
