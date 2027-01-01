import { cn } from "@/lib/utils";
import type { Achievement, AchievementScope } from "../types";
import {
  GAME_FAMILY_COLORS,
  getBadgeColors,
  HUB_DARK,
  HUB_EDGE,
  LOCKED_COLORS,
  TIER_COLORS,
} from "./colors";
import { silhouette } from "./geometry";
import { getSymbol } from "./symbols";

const NUMBER_FONT = "var(--font-sans), 'DM Sans', sans-serif";

/** Where the symbol and number sit, so both stay inside each game's outline. */
const NUMBER_LAYOUT: Record<
  AchievementScope,
  { scale: number; symbolY: number; baseline: number; fontSize: number }
> = {
  classic: { scale: 0.9, symbolY: 33.5, baseline: 75.5, fontSize: 24 },
  mini: { scale: 0.88, symbolY: 33.5, baseline: 75.5, fontSize: 24 },
  max: { scale: 0.9, symbolY: 33.5, baseline: 75.5, fontSize: 24 },
  hex: { scale: 0.8, symbolY: 32.5, baseline: 70.5, fontSize: 22.5 },
  sudoku: { scale: 0.9, symbolY: 33.5, baseline: 75.5, fontSize: 24 },
  mathinik: { scale: 0.74, symbolY: 32.5, baseline: 66, fontSize: 21 },
  hub: { scale: 0.82, symbolY: 32.5, baseline: 74, fontSize: 25 },
};

/** Narrow outlines need a slightly smaller symbol. */
const SYMBOL_SCALE: Partial<Record<AchievementScope, number>> = {
  classic: 0.94,
  mini: 0.94,
  hex: 0.94,
  mathinik: 0.9,
};

const scaledAround = (scale: number, fromY: number, toY: number) =>
  `translate(${(48 * (1 - scale)).toFixed(2)} ${(toY - fromY * scale).toFixed(2)}) scale(${scale})`;

const formatNumber = (value: number) => (value === 1000 ? "1K" : String(value));

function BadgeNumber({
  x = 48,
  y,
  size,
  color,
  children,
}: {
  x?: number;
  y: number;
  size: number;
  color: string;
  children: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={NUMBER_FONT}
      fontWeight={800}
      fontSize={size}
      letterSpacing={-1}
      fill={color}
    >
      {children}
    </text>
  );
}

/** Hub Daily Sweep: a ring in the four game colors with the count inside. */
function HubSweepRing({ number, locked }: { number: number; locked: boolean }) {
  const label = formatNumber(number);
  const long = label.length > 2;
  const size = long ? 22 : 28;
  const gap = 1.6;
  const edge = Math.sqrt(40 * 40 - gap * gap);
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  return (
    <>
      {corners.map(([a, b], index) => (
        <path
          key={index}
          d={`M${48 + a * gap} ${44 + b * gap}L${48 + a * gap} ${(44 + b * edge).toFixed(2)}A40 40 0 0 ${a * b < 0 ? 1 : 0} ${(48 + a * edge).toFixed(2)} ${44 + b * gap}Z`}
          fill={locked ? "var(--badge-locked-ring)" : GAME_FAMILY_COLORS[index]}
        />
      ))}
      <circle
        cx={48}
        cy={44}
        r={23.5}
        fill={locked ? "var(--badge-locked-center)" : "#FFFFFF"}
      />
      <BadgeNumber
        x={long ? 47.5 : 47.6}
        y={Number((44 + size * 0.35).toFixed(2))}
        size={size}
        color={locked ? LOCKED_COLORS.number : HUB_DARK}
      >
        {label}
      </BadgeNumber>
    </>
  );
}

function PlateBadge({
  achievement,
  locked,
}: {
  achievement: Achievement;
  locked: boolean;
}) {
  const { scope, art } = achievement;
  const { symbol, tier } = art;
  const colors = locked ? LOCKED_COLORS : getBadgeColors(scope, tier);
  const dots =
    symbol === "no-hints-hard" ? 3 : symbol === "no-hints-bathala" ? 4 : 0;
  // Bathala Without Hints keeps a plain orange edge. It has no tiers above it.
  const sudokuEdge =
    !locked && symbol === "no-hints-bathala" ? TIER_COLORS.sudoku[3] : null;
  const rim = sudokuEdge ? "none" : colors.rim;
  const inner = silhouette(scope, 10, 6, 76);

  const centerY = dots ? 41 : scope === "mathinik" ? 43 : 44;
  const narrow = SYMBOL_SCALE[scope];
  const label = art.number === undefined ? null : formatNumber(art.number);

  let layout = NUMBER_LAYOUT[scope];
  if (scope === "hub" && label) {
    if (label.length > 2) {
      layout = { scale: 1, symbolY: centerY, baseline: 72, fontSize: 20.5 };
    } else {
      layout = { scale: 1, symbolY: centerY, baseline: 74, fontSize: 22.5 };
    }
  }

  let drawing = getSymbol({
    symbol,
    scope,
    tier,
    y: centerY,
    color: colors.symbol,
    plate: colors.plate,
    locked,
  });
  if (narrow) {
    const shift = scope === "mini" ? 2 : 0;
    drawing = (
      <g transform={scaledAround(narrow, centerY, centerY + shift)}>
        {drawing}
      </g>
    );
  }
  if (label || dots) {
    const scale = dots ? 0.86 : layout.scale;
    const toY = dots ? 38 : layout.symbolY;
    drawing = <g transform={scaledAround(scale, centerY, toY)}>{drawing}</g>;
  }

  return (
    <>
      {/* Keeps the darkest badges visible on a dark background. */}
      {!locked && tier === 1 && symbol !== "compass" && (
        <path
          d={silhouette(scope, 8, 4, 80)}
          fill={colors.plate}
          stroke="var(--badge-halo)"
          strokeWidth={2.6}
        />
      )}
      {rim === "hub" ? (
        <>
          <path d={inner} fill={colors.plate} />
          {HUB_EDGE.map((color, index) => (
            <path
              key={color}
              d={inner}
              fill="none"
              stroke={color}
              strokeWidth={5}
              pathLength={100}
              strokeDasharray="25 75"
              strokeDashoffset={-25 * index}
            />
          ))}
        </>
      ) : sudokuEdge ? (
        <>
          <path d={silhouette(scope, 8, 4, 80)} fill={sudokuEdge} />
          <path d={silhouette(scope, 12.2, 8.2, 71.6)} fill={colors.plate} />
        </>
      ) : scope === "hub" && !locked && tier >= 4 ? (
        <>
          <path d={silhouette(scope, 8, 4, 80)} fill={HUB_DARK} />
          <path d={silhouette(scope, 11, 7, 74)} fill={colors.plate} />
        </>
      ) : (
        <path d={silhouette(scope, 8, 4, 80)} fill={colors.plate} />
      )}
      {(rim === "line" || (symbol === "compass" && !locked)) && (
        <path
          d={silhouette(scope, 12, 8, 72)}
          fill="none"
          stroke={colors.rimColor}
          strokeWidth={2.5}
        />
      )}
      {drawing}
      {label && (
        <BadgeNumber
          y={layout.baseline}
          size={layout.fontSize}
          color={colors.number}
        >
          {label}
        </BadgeNumber>
      )}
      {Array.from({ length: dots }, (_, index) => (
        <circle
          key={index}
          cx={48 - (dots - 1) * 4.5 + index * 9}
          cy={72}
          r={3.1}
          fill={colors.symbol}
        />
      ))}
    </>
  );
}

/**
 * One achievement badge. The outline is the game, the symbol is the feat, and
 * the number is how many. Give it a `label` only when no text names it nearby.
 */
export function AchievementBadge({
  achievement,
  locked = false,
  size = 64,
  label,
  className,
}: {
  achievement: Achievement;
  locked?: boolean;
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 -4 96 96"
      className={cn("achievement-badge block shrink-0", className)}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    >
      {achievement.art.symbol === "hub-sweep" ? (
        <HubSweepRing number={achievement.art.number ?? 1} locked={locked} />
      ) : (
        <PlateBadge achievement={achievement} locked={locked} />
      )}
    </svg>
  );
}
