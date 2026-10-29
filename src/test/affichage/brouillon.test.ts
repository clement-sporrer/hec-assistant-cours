import { describe, expect, it } from "vitest";
import { brouillonInitial, brouillonSchema } from "@/components/assistant/etapes/brouillon";

// Le brouillon gardé dans l'onglet est relu après un rechargement : seule une forme valide est reprise.
describe("brouillon gardé dans l'onglet", () => {
  it("relit un brouillon sauvegardé tel quel", () => {
    const brouillon = { ...brouillonInitial(), session_cible: "H2027", cheminement: "THESIS" };
    const relu = brouillonSchema.safeParse(JSON.parse(JSON.stringify(brouillon)));
    expect(relu.success && relu.data).toEqual(brouillon);
  });

  it("ignore un brouillon d'une forme inattendue", () => {
    expect(brouillonSchema.safeParse({ session_cible: "demain" }).success).toBe(false);
  });
});
