import { describe, expect, it } from "vitest";
import { getFormattedHexDateInPh } from "./time";

// supabase/tests/05_save_hex_round.test.sql checks the same dates, because the
// database decides which Hex words are live.
describe("getFormattedHexDateInPh", () => {
  it.each([
    ["2027-01-03T12:00:00+08:00", "2027-01-01"],
    ["2027-01-04T23:59:59+08:00", "2027-01-01"],
    ["2027-01-05T00:00:00+08:00", "2027-01-05"],
    ["2027-01-06T12:00:00+08:00", "2027-01-05"],
    ["2027-01-07T23:59:59+08:00", "2027-01-05"],
    ["2027-01-08T00:00:00+08:00", "2027-01-08"],
    ["2027-01-09T12:00:00+08:00", "2027-01-08"],
  ])("plays the right round at %s", (at, live) => {
    expect(getFormattedHexDateInPh(new Date(at))).toBe(live);
  });
});
