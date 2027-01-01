import type { ReactNode } from "react";
import type { AchievementScope, BadgeSymbol, BadgeTier } from "../types";
import { GAME_FAMILY_COLORS, WORD_GAME_COLORS } from "./colors";
import { boxPath, silhouette } from "./geometry";

const CENTER_X = 48;
const FAINT = 0.26;
const FLAME =
  "M13 1.4c.4 3.5 2.1 5.1 3.7 7 1.7 2 3 4 3 6.7a7.7 7.7 0 0 1-15.4 0c0-2.2.8-4 2-5.4.5 1.3 1.2 2.1 2.3 2.5-.5-4.3 1-8.3 4.4-10.8Z";
const BOLT = "M14.5 1 3.5 14.2h7L9 23.5 20.5 9.8h-7.2z";

type ShapeProps = { x: number; y: number; size: number; color: string };

function Flame({ x, y, size, color }: ShapeProps) {
  const scale = size / 21.3;
  return (
    <path
      transform={`translate(${(x - 12 * scale).toFixed(2)} ${(y - 12.05 * scale).toFixed(2)}) scale(${scale.toFixed(4)})`}
      d={FLAME}
      fill={color}
    />
  );
}

function Bolt({ x, y, size, color }: ShapeProps) {
  const scale = size / 23;
  return (
    <path
      transform={`translate(${(x - 12 * scale).toFixed(2)} ${(y - 12.2 * scale).toFixed(2)}) scale(${scale.toFixed(2)})`}
      d={BOLT}
      fill={color}
      stroke={color}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  );
}

/** Flames stand on one line. Harder badges have more of them. */
function Flames({
  flames,
  bottom,
  color,
}: {
  flames: [offset: number, height: number][];
  bottom: number;
  color: string;
}) {
  return flames.map(([offset, height]) => (
    <Flame
      key={offset}
      x={CENTER_X + offset}
      y={bottom - height / 2}
      size={height}
      color={color}
    />
  ));
}

const byFlameCount = <T,>(tier: BadgeTier, options: [T, T, T]) =>
  options[Math.ceil(tier / 2) - 1];

function Blocks({
  scope,
  lit,
  y,
  color,
}: {
  scope: AchievementScope;
  lit: number;
  y: number;
  color: string;
}) {
  const size = 13.4;
  const gap = 1.8;
  const spots = [3, 2, 1].flatMap((columns, index) => {
    const width = columns * size + (columns - 1) * gap;
    return Array.from({ length: columns }, (_, column) => ({
      x: CENTER_X - width / 2 + column * (size + gap),
      y: y - 21.9 + (2 - index) * (size + gap),
    }));
  });

  return spots.map((spot, index) => (
    <path
      key={index}
      d={silhouette(scope, spot.x, spot.y, size)}
      fill={color}
      opacity={index < lit ? undefined : FAINT}
    />
  ));
}

function GuessGrid({
  lit,
  y,
  color,
}: {
  lit: number[];
  y: number;
  color: string;
}) {
  return [0, 1, 2, 3].flatMap((row) =>
    [0, 1, 2].map((column) => (
      <path
        key={`${row}-${column}`}
        d={boxPath(
          CENTER_X - 17.4 + column * 12.4,
          y - 23.6 + row * 12.4,
          10,
          10,
          [2.2, 2.2, 2.2, 2.2]
        )}
        fill={color}
        opacity={lit.includes(row) ? undefined : FAINT}
      />
    ))
  );
}

/** Dots on each die, as steps from its center. */
const DICE: [number, number][][] = [
  [[0, 0]],
  [
    [-1, 1],
    [1, -1],
  ],
  [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ],
];
const DICE_CORNERS: [number, number, number, number][] = [
  [9, 2, 2, 2],
  [2, 9, 2, 2],
  [2, 2, 2, 9],
  [2, 2, 9, 2],
];

function Dice({
  y,
  color,
  plate,
}: {
  y: number;
  color: string;
  plate: string;
}) {
  return DICE.map((dots, index) => {
    const left = CENTER_X - 22.2 + (index % 2) * 23.2;
    const top = y - 22.2 + Math.floor(index / 2) * 23.2;
    return (
      <g key={index}>
        <path
          d={boxPath(left, top, 21.2, 21.2, DICE_CORNERS[index])}
          fill={color}
        />
        {dots.map(([dx, dy]) => (
          <circle
            key={`${dx}${dy}`}
            cx={left + 10.6 + dx * 5.2}
            cy={top + 10.6 + dy * 5.2}
            r={2.5}
            fill={plate}
          />
        ))}
      </g>
    );
  });
}

function LightBulb({
  bathala,
  y,
  color,
  plate,
}: {
  bathala: boolean;
  y: number;
  color: string;
  plate: string;
}) {
  return (
    <>
      <path
        d={`M${CENTER_X} ${y - 23}a15 15 0 0 0-9 27v5h18v-5a15 15 0 0 0-9-27Z`}
        fill={color}
      />
      <path
        d={boxPath(CENTER_X - 7, y + 11.5, 14, 5, [1, 1, 2.5, 2.5])}
        fill={color}
      />
      {bathala ? (
        <>
          <Bolt x={CENTER_X} y={y - 7} size={17} color={plate} />
          <path
            d={`M${CENTER_X - 22} ${y + 12}l10-8.5M${CENTER_X + 12} ${y - 16.8}l10-8.5`}
            stroke={color}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </>
      ) : (
        [
          { stroke: plate, strokeWidth: 10 },
          { stroke: color, strokeWidth: 4.5, strokeLinecap: "round" as const },
        ].map((line) => (
          <path
            key={line.strokeWidth}
            d={`M${CENTER_X - 20} ${y + 13}L${CENTER_X + 20} ${y - 21}`}
            {...line}
          />
        ))
      )}
    </>
  );
}

/** Draws a badge's symbol around a center line at `y`. */
export function getSymbol({
  symbol,
  scope,
  tier,
  y,
  color,
  plate,
  locked,
}: {
  symbol: BadgeSymbol;
  scope: AchievementScope;
  tier: BadgeTier;
  y: number;
  color: string;
  plate: string;
  locked: boolean;
}): ReactNode {
  const [classic, mini, max] = WORD_GAME_COLORS.map((c) =>
    locked ? color : c
  );

  switch (symbol) {
    case "sprout":
      return [
        boxPath(CENTER_X + 1, y - 20, 20, 20, [15, 2, 15, 2]),
        boxPath(CENTER_X - 17, y - 11, 16, 16, [2, 12, 2, 12]),
        boxPath(CENTER_X - 2.5, y - 3, 5, 16, [1, 1, 1, 1]),
        boxPath(CENTER_X - 15, y + 13, 30, 7, [3.5, 3.5, 2, 2]),
      ].map((d) => <path key={d} d={d} fill={color} />);
    case "blocks":
      return <Blocks scope={scope} lit={tier} y={y} color={color} />;
    case "flame":
      return (
        <Flames
          bottom={y + 22}
          color={color}
          flames={byFlameCount(tier, [
            [[0, 44]],
            [
              [-14.5, 37],
              [14.5, 37],
            ],
            [
              [-24.5, 27],
              [0, 38],
              [24.5, 27],
            ],
          ])}
        />
      );
    case "bolt-flame": {
      const x = CENTER_X + (Math.ceil(tier / 2) === 2 ? 9 : 0);
      const bottom = y + 23;
      return (
        <>
          <Flames
            bottom={bottom}
            color={color}
            flames={byFlameCount(tier, [
              [],
              [[-18, 23]],
              [
                [-27, 23],
                [27, 23],
              ],
            ])}
          />
          <Flame x={x} y={bottom - 23} size={46} color={color} />
          <Bolt x={x + 0.5} y={bottom - 15.5} size={20} color={plate} />
        </>
      );
    }
    case "first-row":
      return <GuessGrid lit={[0]} y={y} color={color} />;
    case "last-row":
      return <GuessGrid lit={[3]} y={y} color={color} />;
    case "three-rows":
      return <GuessGrid lit={[0, 1, 2]} y={y} color={color} />;
    case "bolt":
      return <Bolt x={CENTER_X} y={y} size={46} color={color} />;
    case "pangram":
      return Array.from({ length: 7 }, (_, index) => {
        const angle = (Math.PI / 3) * index;
        const distance = index === 6 ? 0 : 16;
        const size = 16.5;
        return (
          <path
            key={index}
            d={silhouette(
              "hex",
              CENTER_X + distance * Math.cos(angle) - size / 2,
              y + distance * Math.sin(angle) - size / 2,
              size
            )}
            fill={color}
          />
        );
      });
    case "no-hints-hard":
    case "no-hints-bathala":
      return (
        <LightBulb
          bathala={symbol === "no-hints-bathala"}
          y={y}
          color={color}
          plate={plate}
        />
      );
    case "dice":
      return <Dice y={y} color={color} plate={plate} />;
    case "steps":
      return (
        <>
          {[8, 16, 24].map((height, index) => (
            <path
              key={height}
              d={boxPath(
                CENTER_X - 21 + index * 14.4,
                y + 19 - height,
                12.6,
                height,
                [2.5, 2.5, 2.5, 2.5]
              )}
              fill={color}
            />
          ))}
          <path
            d={silhouette("mathinik", CENTER_X + 7.6, y - 21, 13)}
            fill={color}
          />
        </>
      );
    case "sweep":
      return (
        <>
          <path
            d={silhouette("classic", CENTER_X - 11, y - 25, 22)}
            fill={classic}
          />
          <path d={silhouette("mini", CENTER_X - 24, y, 22)} fill={mini} />
          <path d={silhouette("max", CENTER_X + 2, y, 22)} fill={max} />
        </>
      );
    case "sweep-flame":
      return (
        <>
          <Flames
            bottom={54.5}
            color={locked ? color : GAME_FAMILY_COLORS[2]}
            flames={byFlameCount(tier, [
              [[0, 29]],
              [
                [-8.7, 20.5],
                [8.7, 20.5],
              ],
              [
                [-16.5, 15],
                [0, 27],
                [16.5, 15],
              ],
            ])}
          />
          <path d={silhouette("classic", 22.5, 24.5, 12)} fill={classic} />
          <path d={silhouette("mini", 42, 12.5, 12)} fill={mini} />
          <path d={silhouette("max", 61.5, 24.5, 12)} fill={max} />
        </>
      );
    case "compass":
      return (
        <>
          <circle
            cx={CENTER_X}
            cy={y}
            r={23}
            fill="none"
            stroke={color}
            strokeWidth={4}
            opacity={0.35}
          />
          {GAME_FAMILY_COLORS.map((family, index) => (
            <path
              key={family}
              transform={`rotate(${index * 90} ${CENTER_X} ${y})`}
              d={`M${CENTER_X} ${y - 25}L${CENTER_X + 6.5} ${y - 5.5}H${CENTER_X - 6.5}Z`}
              fill={locked ? color : family}
              stroke={locked ? color : family}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          ))}
          <circle cx={CENTER_X} cy={y} r={4} fill={color} />
        </>
      );
    case "hub-sweep":
      // Drawn by the badge itself, because its ring replaces the plate.
      return null;
  }
}
