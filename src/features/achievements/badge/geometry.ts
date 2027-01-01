import type { AchievementScope } from "../types";

/** Shortens numbers so paths stay small and identical on server and browser. */
const fixed = (value: number) => Number(value.toFixed(2));

/** A box with its own radius for each corner, starting at the top left. */
export function boxPath(
  x: number,
  y: number,
  width: number,
  height: number,
  [topLeft, topRight, bottomRight, bottomLeft]: [number, number, number, number]
) {
  const right = x + width;
  const bottom = y + height;
  const arc = (radius: number, toX: number, toY: number) =>
    `A${fixed(radius)} ${fixed(radius)} 0 0 1 ${fixed(toX)} ${fixed(toY)}`;

  return [
    `M${fixed(x + topLeft)} ${fixed(y)}H${fixed(right - topRight)}`,
    arc(topRight, right, y + topRight),
    `V${fixed(bottom - bottomRight)}`,
    arc(bottomRight, right - bottomRight, bottom),
    `H${fixed(x + bottomLeft)}`,
    arc(bottomLeft, x, bottom - bottomLeft),
    `V${fixed(y + topLeft)}`,
    `${arc(topLeft, x + topLeft, y)}Z`,
  ].join("");
}

/** A polygon with rounded corners. */
function polygonPath(points: [number, number][], radius: number) {
  const toward = (from: [number, number], to: [number, number]) => {
    const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return [0, 1].map((axis) =>
      fixed(from[axis] + ((to[axis] - from[axis]) * radius) / distance)
    );
  };

  return (
    points
      .map((corner, index) => {
        const before = points[(index + points.length - 1) % points.length];
        const after = points[(index + 1) % points.length];
        const start = toward(corner, before).join(" ");
        const end = toward(corner, after).join(" ");
        return `${index ? "L" : "M"}${start}Q${corner.map(fixed).join(" ")} ${end}`;
      })
      .join("") + "Z"
  );
}

/** The outline that tells players which game a badge is from. */
export function silhouette(
  scope: AchievementScope,
  x: number,
  y: number,
  size: number
): string {
  const centerX = x + size / 2;
  const centerY = y + size / 2;

  switch (scope) {
    case "classic": {
      const [round, tight] = [size * 0.42, size * 0.08];
      return boxPath(x, y, size, size, [round, tight, round, tight]);
    }
    case "mini": {
      const [round, tight] = [size * 0.49, size * 0.1];
      return boxPath(x, y + size * 0.03, size, size * 0.94, [
        round,
        round,
        tight,
        tight,
      ]);
    }
    case "max": {
      const r = size * 0.07;
      const side = size * 0.96;
      const inset = size * 0.02;
      return boxPath(x + inset, y + inset, side, side, [r, r, r, r]);
    }
    case "sudoku": {
      const r = size * 0.27;
      const side = size * 0.98;
      const inset = size * 0.01;
      return boxPath(x + inset, y + inset, side, side, [r, r, r, r]);
    }
    case "hex": {
      const h = size * 0.52;
      const w = h * 0.866;
      return polygonPath(
        [
          [centerX, centerY - h],
          [centerX + w, centerY - h / 2],
          [centerX + w, centerY + h / 2],
          [centerX, centerY + h],
          [centerX - w, centerY + h / 2],
          [centerX - w, centerY - h / 2],
        ],
        size * 0.09
      );
    }
    case "mathinik": {
      const h = size * 0.58;
      return polygonPath(
        [
          [centerX, centerY - h],
          [centerX + h, centerY],
          [centerX, centerY + h],
          [centerX - h, centerY],
        ],
        size * 0.17
      );
    }
    case "hub": {
      const r = size / 2;
      return boxPath(x, y, size, size, [r, r, r, r]);
    }
  }
}
