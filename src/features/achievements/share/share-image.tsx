import type { Ref } from "react";
import { AchievementBadge } from "../badge/achievement-badge";
import { SCOPE_INFO } from "../games";
import type { Achievement } from "../types";
import { CelebrationShapes, getUnlockColors } from "../unlocks/celebration";
import { splitLines } from "./share-text";

const WIDTH = 400;
const HEIGHT = 500;
/** The space above the logo. */
const TOP = 28;
const BOTTOM = 444;
const CENTER = WIDTH / 2;
const SHOWN = 3;

const FONT = "var(--font-sans), 'DM Sans', sans-serif";

function Lines({
  lines,
  x = CENTER,
  y,
  size,
  lineHeight,
  weight = 400,
  spacing,
  color = "#FFFFFF",
}: {
  lines: string[];
  x?: number;
  /** The top of the first line. */
  y: number;
  size: number;
  lineHeight: number;
  weight?: number;
  spacing?: number;
  color?: string;
}) {
  return lines.map((line, index) => (
    <text
      key={index}
      x={x}
      y={y + lineHeight * index + lineHeight / 2 + size * 0.35}
      textAnchor="middle"
      fontFamily={FONT}
      fontSize={size}
      fontWeight={weight}
      letterSpacing={spacing}
      fill={color}
    >
      {line}
    </text>
  ));
}

function Logo() {
  return (
    <>
      <g transform="translate(124 444) scale(0.2727)">
        <path
          d="M0 24C0 10.7452 10.7452 0 24 0H102C106.418 0 110 3.58172 110 8V86C110 99.2548 99.2548 110 86 110H8C3.58172 110 0 106.418 0 102V24Z"
          fill="#252827"
        />
        <path
          d="M61.5 52.5H36.5C25.4543 52.5 16.5 43.5457 16.5 32.5C16.5 21.4543 25.4543 12.5 36.5 12.5H61.5V52.5Z"
          fill="#38E18C"
        />
        <rect x="66.5" y="12.5" width="30" height="40" fill="#8759F3" />
        <path
          d="M48.5 57.5H73.5C84.5457 57.5 93.5 66.4543 93.5 77.5C93.5 88.5457 84.5457 97.5 73.5 97.5H48.5V57.5Z"
          fill="#499AEE"
        />
        <rect x="13.5" y="57.5" width="30" height="40" fill="#E23B3B" />
      </g>
      <g fontFamily={FONT} fontSize={22} letterSpacing={-0.9} fill="#FFFFFF">
        <text x={237} y={466.5} textAnchor="end" fontWeight={700}>
          Saltong
        </text>
        <text x={237} y={466.5} fontWeight={300}>
          Hub
        </text>
      </g>
    </>
  );
}

function SingleBadge({ achievement }: { achievement: Achievement }) {
  const { scope, name, description } = achievement;
  const { pale } = getUnlockColors(scope);
  const nameLines = splitLines(name, 17);
  const ruleLines = splitLines(description, 34);

  const textHeight = 36 + nameLines.length * 43 + 8 + ruleLines.length * 24;
  const size = Math.min(212, BOTTOM - TOP - textHeight);
  const top = TOP + (BOTTOM - TOP - textHeight - size) / 2;
  const nameTop = top + size + 36;
  const ruleTop = nameTop + nameLines.length * 43 + 8;

  return (
    <>
      <g transform={`translate(${CENTER - size / 2} ${top})`}>
        <AchievementBadge achievement={achievement} size={size} />
      </g>
      <Lines
        lines={[SCOPE_INFO[scope].name]}
        y={top + size + 14}
        size={17}
        lineHeight={22}
        weight={600}
        color={pale}
      />
      <Lines
        lines={nameLines}
        y={nameTop}
        size={40}
        lineHeight={43}
        weight={800}
        spacing={-1.4}
      />
      <Lines
        lines={ruleLines}
        y={ruleTop}
        size={17}
        lineHeight={24}
        color={pale}
      />
    </>
  );
}

function ManyBadges({ achievements }: { achievements: Achievement[] }) {
  const { pale } = getUnlockColors("hub");
  const shown = achievements.slice(0, SHOWN);
  const more = achievements.length - shown.length;
  const column = (WIDTH - 40) / shown.length;
  const names = shown.map(({ name }) => splitLines(name, 13));
  const tallest = Math.max(...names.map((lines) => lines.length));

  const height = 43 + 28 + 108 + 8 + tallest * 20 + 20 + (more ? 42 : 0);
  const top = TOP + (BOTTOM - TOP - height) / 2;
  const badgeTop = top + 43 + 28;
  const nameTop = badgeTop + 108 + 8;

  return (
    <>
      <Lines
        lines={[`${achievements.length} new badges`]}
        y={top}
        size={40}
        lineHeight={43}
        weight={800}
        spacing={-1.4}
      />
      {shown.map((achievement, index) => {
        const x = 20 + column * (index + 0.5);
        return (
          <g key={achievement.id}>
            <g transform={`translate(${x - 54} ${badgeTop})`}>
              <AchievementBadge achievement={achievement} size={108} />
            </g>
            <Lines
              lines={names[index]}
              x={x}
              y={nameTop}
              size={16}
              lineHeight={20}
              weight={700}
            />
            <Lines
              lines={[SCOPE_INFO[achievement.scope].shortName]}
              x={x}
              y={nameTop + names[index].length * 20}
              size={16}
              lineHeight={20}
              color={pale}
            />
          </g>
        );
      })}
      {more > 0 && (
        <Lines
          lines={[`+${more} more`]}
          y={top + height - 22}
          size={17}
          lineHeight={22}
          weight={600}
          color={pale}
        />
      )}
    </>
  );
}

/** The picture players share. It holds the badge and never the player. */
export function ShareImage({
  achievements,
  label,
  className,
  ref,
}: {
  achievements: Achievement[];
  label: string;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const single = achievements.length === 1;
  const scope = single ? achievements[0].scope : "hub";
  const { dark, bright } = getUnlockColors(scope);

  return (
    <div className={`dark ${className ?? ""}`}>
      <svg
        ref={ref}
        role="img"
        aria-label={label}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block size-full"
      >
        <rect width={WIDTH} height={HEIGHT} fill={dark} />
        <CelebrationShapes
          still
          layout={single ? "imageSingle" : "imageMany"}
          scope={scope}
          rayColor={
            scope === "hub"
              ? "#323735"
              : `color-mix(in srgb, ${bright} 16%, ${dark})`
          }
        />
        {single ? (
          <SingleBadge achievement={achievements[0]} />
        ) : (
          <ManyBadges achievements={achievements} />
        )}
        <Logo />
      </svg>
    </div>
  );
}
