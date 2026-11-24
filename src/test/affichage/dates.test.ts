import { describe, expect, it } from "vitest";
import { dateCourte } from "@/lib/texte/dates";

describe("date lisible", () => {
  it("garde le jour d'une date seule, quel que soit le fuseau", () => {
    expect(dateCourte("2026-11-02")).toBe("2 novembre 2026");
  });
});
