import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { TraceRecherche } from "@/domain/direction/statistiques";
import {
  chargerProgrammeOfficiel,
  listerProgrammesOfficiels,
} from "@/server/catalogue/programmes/charger-programme.server";
import { codeDeBase } from "@/data/codes-cours";
import { chargerContexteRapport } from "@/server/statistiques/contexte-rapport.server";
import { construireRapportSession } from "@/server/statistiques/rapport-session";

// Le rapport de session doit tenir pour n'importe quel programme, pas seulement ceux en intelligence d'affaires.
// On en tire quelques-uns au hasard, toujours les mêmes d'une exécution à l'autre : la graine est fixe.
const SESSION = "H2027";
const GRAINE = 20261110;
const PROGRAMMES_TIRES = 15;
const COURS_PAR_RECHERCHE = 3;
const MAINTENANT = new Date("2026-11-10T12:00:00Z");
const aLesProgrammes = existsSync("data/clean/programmes/index.json");

// Générateur congruentiel : assez pour un tirage reproductible, sans dépendance.
function tirage(graine: number) {
  let etat = graine;
  return () => {
    etat = (etat * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return etat / 4_294_967_296;
  };
}

function tirer<T>(elements: T[], nombre: number, hasard: () => number): T[] {
  const reste = [...elements];
  const tires: T[] = [];
  while (tires.length < nombre && reste.length > 0)
    tires.push(...reste.splice(Math.floor(hasard() * reste.length), 1));
  return tires;
}

const trace = (programme: string, cours_proposes: string[]): TraceRecherche => ({
  survenue_le: MAINTENANT.toISOString(),
  programme,
  session_cible: SESSION,
  statut: "scenarios_disponibles",
  nombre_cours_demandes: cours_proposes.length,
  nombre_cours_obtenus: cours_proposes.length,
  cours_proposes,
  cours_retenus_par_regles: [],
  causes_decisives: [],
  duree_premier_horaire_s: null,
});

describe.skipIf(!aLesProgrammes)("rapport de session, programmes tirés au hasard", () => {
  const hasard = tirage(GRAINE);
  const tires = tirer(
    listerProgrammesOfficiels().filter(
      (p) => p.nombre_groupes > 0 && !p.id.includes("intelligence-affaires"),
    ),
    PROGRAMMES_TIRES,
    hasard,
  );

  it("tire assez de programmes, hors intelligence d'affaires", () => {
    expect(tires).toHaveLength(PROGRAMMES_TIRES);
  });

  it.each(tires.map((p) => [p.id]))(
    "%s : la demande fait face aux places du programme",
    async (id) => {
      const officiel = await chargerProgrammeOfficiel(id);
      const offerts = [
        ...new Set(
          officiel.groupes
            .filter((g) => g.session_id === SESSION)
            .map((g) => codeDeBase(g.cours_id.replace(/^C_/, ""))),
        ),
      ];
      const contexte = await chargerContexteRapport(id, SESSION);
      expect(contexte.programmes).toEqual([id]);
      if (offerts.length === 0) return expect(contexte.places.size).toBe(0);

      const proposes = tirer(offerts, COURS_PAR_RECHERCHE, hasard);
      const rapport = construireRapportSession(
        [trace(id, proposes), trace("un-autre-programme", proposes)],
        SESSION,
        contexte.places,
        contexte.titres,
        contexte.places_relevees_le,
        MAINTENANT,
        [],
        contexte.programmes,
      );
      // La recherche d'un autre programme ne compte pas.
      expect(rapport.total).toBe(1);
      expect(rapport.demande.map((d) => d.code).sort()).toEqual([...proposes].sort());
      for (const ligne of rapport.demande) {
        expect(ligne.groupes, `${id} ${ligne.code} : groupes`).toBeGreaterThan(0);
        expect(ligne.recherches).toBe(1);
        // Des places, sauf si tous les groupes du cours sont complets ou sans capacité publiée.
        if (ligne.places !== null) expect(ligne.places).toBeGreaterThan(0);
        else
          expect(ligne.groupes_complets, `${id} ${ligne.code} : places`).toBeGreaterThanOrEqual(0);
      }
      expect(rapport.places_relevees_le).toBe(officiel.extrait_le);
    },
  );
});
