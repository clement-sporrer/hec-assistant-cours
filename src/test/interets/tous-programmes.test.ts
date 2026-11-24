import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  chargerProgrammeOfficiel,
  listerProgrammesOfficiels,
} from "@/server/catalogue/programmes/charger-programme.server";
import { catalogueDuParcours } from "@/server/catalogue/programmes/vers-catalogue";
import { pertinencesDesInterets } from "@/server/moteur/pertinence/fusion";
import {
  construireIndexCours,
  type FicheIndexee,
} from "@/server/moteur/pertinence/lexique/index-cours";
import { lirePertinence } from "@/server/moteur/pertinence/lecture";
import { recommander } from "@/server/moteur/recommander";
import { reglesOfficielles } from "@/server/regles/regles-officielles";
import { codesParProgramme } from "@/test/interets/codes-programmes";
import { profilTest, requeteTest } from "@/test/moteur/fixture";

// Le sujet libre doit valoir pour tous les programmes servis. S'exécute si les données générées sont présentes.
const CHEMIN_DESCRIPTIONS = "data/clean/descriptions-cours.json";
const programmes = listerProgrammesOfficiels();
// Le moteur est le même pour tous les programmes : un sur cinq suffit à le prouver sans saturer la machine de test.
const UN_PROGRAMME_SUR = 5;
const SUJET = "gouvernance des données et apprentissage automatique";

// Cours des programmes sans fiche publique sur hec.ca (relevés le 2 nov. 2026). Si la liste change, la couverture change.
const COURS_SANS_DESCRIPTION = ["60032", "60032A", "80300", "80300A"];

describe.skipIf(programmes.length === 0 || !existsSync(CHEMIN_DESCRIPTIONS))(
  "sujet libre sur tous les programmes officiels",
  () => {
    const index = construireIndexCours(
      JSON.parse(readFileSync(CHEMIN_DESCRIPTIONS, "utf-8")) as Record<string, FicheIndexee>,
    );
    const interets = { texte: SUJET, familles: ["marches_investissement", "strategie"] };
    const pertinences = pertinencesDesInterets(index, interets)!;

    it("trouve une description pour chaque cours de chaque programme, sauf ceux connus", () => {
      const sans = new Set<string>();
      for (const codes of codesParProgramme().values())
        for (const code of codes)
          if (lirePertinence(pertinences, code).statut === "sans_description") sans.add(code);
      expect([...sans].sort()).toEqual(COURS_SANS_DESCRIPTION);
    });

    it("ne change jamais la disponibilité d'une recherche : le sujet classe, il n'écarte pas", async () => {
      for (const resume of programmes.filter((_, i) => i % UN_PROGRAMME_SUR === 0)) {
        const programme = await chargerProgrammeOfficiel(resume.id);
        const parcours = programme.parcours[0];
        if (!parcours) continue;
        const catalogue = catalogueDuParcours(programme, parcours);
        const profil = profilTest({
          programme: resume.id,
          cheminement: null,
          parcours: parcours.nom,
        });
        const regles = reglesOfficielles(programme);
        const preferences = { nombre_cours: { valeur: 3, imperatif: false } };
        const sans = recommander(catalogue, regles, requeteTest(preferences, { profil }));
        const avec = recommander(
          catalogue,
          regles,
          requeteTest(
            {
              ...preferences,
              interets,
            },
            { profil },
          ),
          pertinences,
        );
        expect(avec.statut, `${resume.id} / ${parcours.nom}`).toBe(sans.statut);
      }
    }, 120_000);
  },
);
