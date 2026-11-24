import { describe, expect, it } from "vitest";
import { porteeDirectionSchema } from "@/domain/direction/portee";

describe("portée de /direction gardée dans l'adresse", () => {
  it("rouvre la section, la vue et la session lues dans l'adresse", () => {
    const lu = { section: "inscriptions", vue: "programme", session: "H2027" };
    expect(porteeDirectionSchema.parse(lu)).toEqual(lu);
  });

  it("ouvre la vue d'ensemble de toute l'école sans rien dans l'adresse", () => {
    expect(porteeDirectionSchema.parse({})).toEqual({
      section: "synthese",
      vue: "ecole",
      session: "A2026",
    });
  });

  it("remplace une valeur inconnue par celle par défaut au lieu d'échouer", () => {
    expect(porteeDirectionSchema.parse({ section: "inconnue", session: "Z1999" }).section).toBe(
      "synthese",
    );
  });
});
