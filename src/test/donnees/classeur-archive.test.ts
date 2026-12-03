import { describe, expect, it } from "vitest";
import { codeDeBase } from "@/data/codes-cours";
import { natureCategorie } from "@/domain/catalogue";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import {
  chargerProgrammeOfficiel,
  listerProgrammesDeLaVersion,
} from "@/server/catalogue/programmes/charger-programme.server";

// Le classeur reste la source des programmes IA 2025-2026 (poids spécialisation et programme, parcours types) ;
// l'archive de hec.ca, lue pour la même année, le contrôle : un écart veut dire qu'une des deux sources a changé.
const VERSION = "2025-2026";
const MSC_IA = "maitrise-intelligence-affaires";
const chargement = chargerCatalogue();
const estDisponible =
  chargement.estDisponible && listerProgrammesDeLaVersion(VERSION).some((p) => p.id === MSC_IA);

describe.skipIf(!estDisponible)(
  "classeur de la M. Sc. IA contre l'archive de hec.ca 2025-2026",
  () => {
    const classeur = chargement.estDisponible ? chargement.catalogue : null!;
    const codesDuClasseur = (natures: string[]) =>
      new Set(
        classeur.cours
          .filter((c) => natures.includes(natureCategorie(c.categorie)))
          .filter((c) => c.exclu_des_cohortes_des === null)
          .map((c) => codeDeBase(c.code)),
      );
    const codesDeLArchive = async (nature: string) => {
      const programme = await chargerProgrammeOfficiel(MSC_IA, VERSION);
      return new Set(
        programme.parcours
          .flatMap((p) => p.blocs)
          .filter((b) => b.nature === nature)
          .flatMap((b) => b.codes.map(codeDeBase)),
      );
    };

    it("a les mêmes cours obligatoires", async () => {
      const archive = await codesDeLArchive("obligatoire_programme");
      expect([...archive].sort()).toEqual(
        [...codesDuClasseur(["obligatoire_specialisation", "obligatoire_programme"])].sort(),
      );
    });

    it("n'a aucune option ni aucun cours avancé absents de la page publiée", async () => {
      const archive = await codesDeLArchive("option_specialisation");
      const absents = [...codesDuClasseur(["option_specialisation", "avance"])].filter(
        (code) => !archive.has(code),
      );
      expect(absents).toEqual([]);
    });
  },
);
