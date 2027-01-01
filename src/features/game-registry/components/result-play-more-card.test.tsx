import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ResultPlayMoreCard from "./result-play-more-card";

vi.mock("@/features/balita/fonts", () => ({
  balitaDisplay: { className: "" },
  balitaSans: { className: "" },
}));

describe("ResultPlayMoreCard", () => {
  it("places the Balita banner above the ordered game groups", () => {
    const markup = renderToStaticMarkup(
      <ResultPlayMoreCard currentGameId="classic" />
    );
    const labels = [
      "Take the quiz",
      "Play More Games",
      "Saltong</h3>",
      "Saltong Classic Vault",
      "Saltong Max",
      "Saltong Mini",
      "Saltong Hex",
      "Mathinik",
      "Sudoku",
      "Other Games",
      "Singtonado",
      "Balita of the Week</",
    ];

    let end = 0;
    for (const label of labels) {
      const index = markup.indexOf(label, end);
      expect(index, label).toBeGreaterThanOrEqual(end);
      end = index + label.length;
    }

    expect(markup).toContain("utm_content=results_banner");
    expect(markup).toContain("utm_content=results_games");
    expect(markup).toContain('href="/play/vault"');
    expect(markup).not.toContain("Play previous rounds of Saltong Classic");
    expect(markup).not.toContain("four-letter word");
    expect(markup).not.toContain("seven-letter word");
    expect(markup).not.toContain("border-l");
  });

  it("keeps the new badges and Sudoku’s next difficulty option", () => {
    const markup = renderToStaticMarkup(
      <ResultPlayMoreCard
        currentGameId="sudoku"
        leadingItems={[<div key="next">Next difficulty</div>]}
      />
    );

    expect(markup).toContain("Next difficulty");
    expect(markup).toContain('href="/play/sudoku/vault"');
    expect(markup.match(/>New</gi)).toHaveLength(1);
  });
});
