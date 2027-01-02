import { describe, expect, it } from "vitest";
import {
  checkMathinikSolution,
  getMathinikSteps,
  type MathinikStep,
} from "./solution";

// December 3, 2026 from the plan: 726 = (10 × 75) − (25 − 1)
const round = { deck: [10, 75, 25, 1, 4, 6], target: 726 };
const deck = (index: number) => ({ from: "deck", index }) as const;
const step = (index: number) => ({ from: "step", index }) as const;
const solution: MathinikStep[] = [
  { first: deck(0), operator: "×", second: deck(1) },
  { first: deck(2), operator: "-", second: deck(3) },
  { first: step(0), operator: "-", second: step(1) },
];

describe("checkMathinikSolution", () => {
  it("returns the equations of an exact solve", () => {
    expect(checkMathinikSolution(round, solution)).toEqual([
      "10 × 75 = 750",
      "25 - 1 = 24",
      "750 - 24 = 726",
    ]);
  });

  it("leaves out equations the answer doesn't need", () => {
    const withExtra: MathinikStep[] = [
      { first: deck(4), operator: "+", second: deck(5) },
      solution[0],
      solution[1],
      { first: step(1), operator: "-", second: step(2) },
    ];
    expect(checkMathinikSolution(round, withExtra)).toHaveLength(3);
  });

  it.each<[string, MathinikStep[]]>([
    ["nothing", []],
    ["a near miss", solution.slice(0, 2)],
    [
      "the same number twice",
      [
        solution[0],
        { first: deck(0), operator: "+", second: deck(4) },
        { first: step(0), operator: "-", second: step(1) },
      ],
    ],
    ["a number outside the deck", [{ ...solution[0], first: deck(9) }]],
    ["a result from later on", [solution[2], solution[0], solution[1]]],
    ["a result used by itself", [{ ...solution[0], first: step(0) }]],
    [
      "a division with a remainder",
      [{ first: deck(1), operator: "÷", second: deck(0) }],
    ],
  ])("rejects %s", (_, steps) => {
    expect(checkMathinikSolution(round, steps)).toBeNull();
  });

  it("rejects one result used twice", () => {
    expect(
      checkMathinikSolution({ deck: [2, 3], target: 25 }, [
        { first: deck(0), operator: "+", second: deck(1) },
        { first: step(0), operator: "×", second: step(0) },
      ])
    ).toBeNull();
  });
});

describe("getMathinikSteps", () => {
  it("describes the finished rows by position", () => {
    const slot = (sourceId: string) => ({ value: 0, sourceId });
    expect(
      getMathinikSteps([
        { id: "a", first: slot("deck-0") },
        {
          id: "b",
          first: slot("deck-0"),
          operator: "×",
          second: slot("deck-1"),
        },
        {
          id: "c",
          first: slot("computed-b"),
          operator: "-",
          second: slot("deck-2"),
        },
      ])
    ).toEqual([
      { first: deck(0), operator: "×", second: deck(1) },
      { first: step(0), operator: "-", second: deck(2) },
    ]);
  });
});
