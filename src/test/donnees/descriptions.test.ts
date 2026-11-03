import { describe, expect, it } from "vitest";
import { ficheDuCours } from "@/server/catalogue/descriptions.server";

describe("fiches des cours", () => {
  it("donne la description publique d'un cours du programme", async () => {
    const fiche = await ficheDuCours("60701");
    expect(fiche?.description).toMatch(/intelligence d'affaires/);
  });

  it("renvoie null pour un numéro sans description", async () => {
    expect(await ficheDuCours("00000")).toBeNull();
  });
});
