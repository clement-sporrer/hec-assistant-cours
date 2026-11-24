import { describe, expect, it } from "vitest";
import type { RemplissageCours, RemplissageProgramme } from "@/domain/direction/remplissage";
import { COUT_ENSEIGNEMENT_PAR_GROUPE } from "@/data/direction/hypotheses-gain";
import {
  coursComplets,
  coursSousRemplis,
  enseignementEngage,
  placesLibres,
  programmesBloques,
  programmesSousRemplis,
} from "@/domain/direction/priorites";
import { montantArrondi } from "@/lib/affichage/synthese-direction";

const programme = (id: string, obligatoires: number, sousMoitie: number): RemplissageProgramme => ({
  id,
  titre: id,
  type: null,
  cours: 10,
  cours_complets: obligatoires,
  obligatoires_complets: obligatoires,
  cours_sous_moitie: sousMoitie,
  inscrits: 100,
  places: 200,
});

const cours = (
  code: string,
  signal: RemplissageCours["signal"],
  inscrits: number | null,
  places: number | null,
  estObligatoire = false,
): RemplissageCours => ({
  code,
  titre: code,
  est_obligatoire: estObligatoire,
  groupes: 1,
  groupes_complets: signal === "sature" ? 1 : 0,
  inscrits,
  places,
  signal,
});

describe("montant tiré d'un constat", () => {
  it("multiplie les groupes à moitié vides par le coût supposé d'un groupe", () => {
    expect(enseignementEngage(105)).toBe(105 * COUT_ENSEIGNEMENT_PAR_GROUPE);
  });

  it("écrit un ordre de grandeur, en millions au-delà du million", () => {
    expect(montantArrondi(1_207_500)).toBe("1,2 M$");
    expect(montantArrondi(126_700).replace(/\s/g, " ")).toBe("126 500 $");
  });
});

describe("où agir d'abord, pour l'école", () => {
  const programmes = [programme("a", 0, 4), programme("b", 2, 0), programme("c", 5, 1)];

  it("classe les programmes par nombre d'obligatoires complets et écarte ceux qui n'en ont pas", () => {
    expect(programmesBloques(programmes, 5).map((p) => p.id)).toEqual(["c", "b"]);
  });

  it("classe les programmes par nombre de cours à moitié vides", () => {
    expect(programmesSousRemplis(programmes, 1).map((p) => p.id)).toEqual(["a"]);
  });
});

describe("où agir d'abord, pour un programme", () => {
  const liste = [
    cours("option-complete", "sature", null, null),
    cours("obligatoire-complet", "sature", null, null, true),
    cours("peu-vide", "sous_utilise", 20, 45),
    cours("tres-vide", "sous_utilise", 5, 60),
    cours("equilibre", "equilibre", 40, 45),
    cours("non-mesure", "non_mesure", null, null),
  ];

  it("met les obligatoires complets avant les options complètes", () => {
    expect(coursComplets(liste).map((c) => c.code)).toEqual([
      "obligatoire-complet",
      "option-complete",
    ]);
  });

  it("met en premier le cours qui laisse le plus de places libres", () => {
    expect(coursSousRemplis(liste).map((c) => c.code)).toEqual(["tres-vide", "peu-vide"]);
  });

  it("compte les places libres des seuls cours à moitié vides", () => {
    expect(placesLibres(liste)).toBe(25 + 55);
  });
});
