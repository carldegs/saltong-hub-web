import {
  isMathinikEquationComplete,
  solveMathinikOperation,
  type MathinikEquationRow,
  type MathinikOperator,
} from "./utils";

/** One of the round's numbers, or the result of an earlier step. */
export type MathinikStepInput =
  { from: "deck"; index: number } | { from: "step"; index: number };

export type MathinikStep = {
  first: MathinikStepInput;
  operator: MathinikOperator;
  second: MathinikStepInput;
};

/** Describes the board by position, so the server can work it out itself. */
export function getMathinikSteps(rows: MathinikEquationRow[]): MathinikStep[] {
  const complete = rows.filter(isMathinikEquationComplete);
  const toInput = (sourceId: string): MathinikStepInput =>
    sourceId.startsWith("deck-")
      ? { from: "deck", index: Number(sourceId.slice("deck-".length)) }
      : {
          from: "step",
          index: complete.findIndex(({ id }) => sourceId === `computed-${id}`),
        };

  return complete.map(({ first, operator, second }) => ({
    first: toInput(first!.sourceId),
    operator: operator!,
    second: toInput(second!.sourceId),
  }));
}

/**
 * Finds the shortest way these steps reach the target exactly, and returns only
 * the equations it needs. Returns null when none of them do, or when a number
 * or a result is used twice along the way.
 */
export function checkMathinikSolution(
  { deck, target }: { deck: number[]; target: number },
  steps: MathinikStep[]
): string[] | null {
  const solutions = steps.flatMap((_, index) => {
    const used = new Set<string>();
    const equations: string[] = [];

    const solve = (stepIndex: number): number => {
      const { first, operator, second } = steps[stepIndex];
      const [a, b] = [first, second].map(({ from, index: inputIndex }) => {
        const source = `${from}-${inputIndex}`;
        if (used.has(source)) throw new Error("Used twice.");
        used.add(source);

        if (from === "deck") {
          const value = deck[inputIndex];
          if (value === undefined) throw new Error("No such number.");
          return value;
        }
        if (inputIndex < 0 || inputIndex >= stepIndex) {
          throw new Error("Not an earlier step.");
        }
        return solve(inputIndex);
      });

      const result = solveMathinikOperation(a, operator, b);
      equations.push(`${a} ${operator} ${b} = ${result}`);
      return result;
    };

    try {
      return solve(index) === target ? [equations] : [];
    } catch {
      return [];
    }
  });

  return solutions.sort((a, b) => a.length - b.length)[0] ?? null;
}
