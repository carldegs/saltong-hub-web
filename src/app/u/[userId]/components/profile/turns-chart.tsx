const SIZE = 92;
const CENTER = { x: 150, y: 126 };

/** A spider chart of how many wins took each number of turns. */
export function TurnsChart({ turns }: { turns: number[] }) {
  // Whole steps, so a chart with only a few wins still fills its rings.
  const top = Math.max(...turns, 3);
  const point = (index: number, radius: number) => {
    const angle = (2 * Math.PI * index) / turns.length;
    return {
      x: Number((CENTER.x + radius * Math.sin(angle)).toFixed(1)),
      y: Number((CENTER.y - radius * Math.cos(angle)).toFixed(1)),
    };
  };
  const toPath = (points: { x: number; y: number }[]) =>
    points.map(({ x, y }) => `${x},${y}`).join(" ");
  const values = turns.map((count, index) =>
    point(index, (SIZE * count) / top)
  );

  return (
    <svg
      role="img"
      aria-label={`Wins by turn: ${turns
        .map((count, index) => `turn ${index + 1}, ${count}`)
        .join("; ")}`}
      viewBox="0 -14 300 282"
      className="mx-auto block w-full max-w-80"
    >
      <g className="stroke-border fill-none" strokeWidth={1.2}>
        {[1, 2, 3].map((ring) => (
          <polygon
            key={ring}
            points={toPath(
              turns.map((_, index) => point(index, (SIZE * ring) / 3))
            )}
          />
        ))}
        {turns.map((_, index) => {
          const { x, y } = point(index, SIZE);
          return <path key={index} d={`M${CENTER.x} ${CENTER.y}L${x} ${y}`} />;
        })}
      </g>
      <polygon
        points={toPath(values)}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {values.map(({ x, y }, index) => (
        <circle key={index} cx={x} cy={y} r={4} fill="currentColor" />
      ))}
      {turns.map((count, index) => {
        const { x, y } = point(index, SIZE + 15);
        const middle = Math.abs(x - CENTER.x) < 5;
        const anchor = middle ? "middle" : x > CENTER.x ? "start" : "end";
        const top = middle ? (y < CENTER.y ? y - 8 : y + 4) : y - 3;
        return (
          <g key={index} textAnchor={anchor}>
            <text x={x} y={top} fontSize={13} className="fill-muted-foreground">
              Turn {index + 1}
            </text>
            <text
              x={x}
              y={top + 16}
              fontSize={15}
              fontWeight={700}
              className="fill-foreground"
            >
              {count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
