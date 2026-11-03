import { describe, expect, it } from "vitest";
import {
  libelleActivite,
  phraseEtat,
  phraseFin,
  sessionAvecArticle,
  sessionDansLaPhrase,
} from "@/lib/phrase-etat";

const credits = (restants: number, reserves: number) => ({
  total: 45,
  faits: 45 - restants - reserves,
  reserves,
  restants,
});

describe("phrase d'état du tableau de bord", () => {
  it("dit les crédits de cours qui restent et l'activité nommée par le parcours", () => {
    expect(phraseEtat(credits(18, 24), "Mémoire")).toBe(
      "Il vous reste 18 crédits de cours et le mémoire (24 crédits).",
    );
  });

  it("dit que les cours sont faits quand seule l'activité reste", () => {
    expect(phraseEtat(credits(0, 9), "Projet supervisé")).toBe(
      "Vos cours sont faits ; il reste le projet supervisé (9 crédits).",
    );
  });

  it("dit que le programme est complet", () => {
    expect(phraseEtat(credits(0, 0), null)).toBe("Votre programme est complet.");
  });

  it("nomme l'activité sans parcours connu", () => {
    expect(libelleActivite(null, 6)).toBe("l'activité de fin de programme (6 crédits)");
  });
});

describe("fin des cours", () => {
  it("date la fin d'après le plan", () => {
    const plan = { fin_des_cours: { id: "A2027" }, credits_sans_cours_connus: 0 };
    expect(phraseFin(plan)).toBe("Fin des cours prévue à l'automne 2027.");
  });

  it("ne date pas la fin quand des crédits restent sans cours connus", () => {
    expect(phraseFin({ fin_des_cours: null, credits_sans_cours_connus: 36 })).toContain(
      "36 crédits restent sans cours connus",
    );
  });

  it("attend le plan", () => {
    expect(phraseFin(null)).toBeNull();
  });

  it("met les sessions dans la phrase", () => {
    expect([sessionAvecArticle("H2027"), sessionDansLaPhrase("E2027")]).toEqual([
      "l'hiver 2027",
      "à l'été 2027",
    ]);
  });
});
