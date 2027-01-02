import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ runSave: vi.fn(), rpc: vi.fn() }));
vi.mock("@/features/achievements/saves/run-save", () => ({
  runSave: mocks.runSave,
}));

import { saveHexRound } from "./actions";

const saveRef = "00000000-0000-4000-8000-000000000001";

describe("saveHexRound", () => {
  beforeEach(() => {
    mocks.runSave.mockImplementation((save) =>
      save({ rpc: mocks.rpc }, "player")
    );
  });
  afterEach(() => {
    mocks.runSave.mockReset();
    mocks.rpc.mockReset();
  });

  it("saves one word for the player in the session", async () => {
    await saveHexRound({ date: "2027-01-01", word: "wala", saveRef });
    expect(mocks.rpc).toHaveBeenCalledWith("save_hex_round", {
      p_user: "player",
      p_date: "2027-01-01",
      p_word: "wala",
      p_reveal: false,
      p_save_ref: saveRef,
    });
  });

  it("reveals the answers when there is no word", async () => {
    await saveHexRound({ date: "2027-01-01", saveRef });
    expect(mocks.rpc).toHaveBeenCalledWith(
      "save_hex_round",
      expect.objectContaining({ p_word: null, p_reveal: true })
    );
  });

  it("rejects bad input before it reaches the database", async () => {
    for (const word of ["", "a,b", "w4la"]) {
      await expect(
        saveHexRound({ date: "2027-01-01", word, saveRef })
      ).resolves.toEqual({ ok: false, reason: "invalid" });
    }
    expect(mocks.runSave).not.toHaveBeenCalled();
  });
});
