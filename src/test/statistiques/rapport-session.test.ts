import { describe, expect, it } from "vitest";
import type { HorairesHec } from "@/domain/horaires";
import type { TraceRecherche } from "@/domain/direction/statistiques";
import { chargerCatalogue, groupesOfficiels } from "@/server/catalogue/charger-catalogue.server";
import { construireRapportSession, placesParCours } from "@/server/statistiques/rapport-session";

const MAINTENANT = new Date("2026-11-02T12:00:00Z");
const AUCUNES_PLACES = new Map();
const AUCUN_TITRE = new Map<string, string>();

const trace = (extra: Partial<TraceRecherche>): TraceRecherche => ({
  survenue_le: MAINTENANT.toISOString(),
  programme: "msc",
  session_cible: "H2027",
  statut: "scenarios_disponibles",
  nombre_cours_demandes: 3,
  nombre_cours_obtenus: 3,
  cours_proposes: [],
  cours_retenus_par_regles: [],
  causes_decisives: [],
  duree_premier_horaire_s: null,
  ...extra,
});

type GroupeHec = HorairesHec["groupes"][number];
const groupe = (extra: Partial<GroupeHec>): GroupeHec => ({
  id: "g",
  cours_id: "C_60105",
  session_id: "H2027",
  numero: "J01",
  est_provisoire: false,
  seances: [],
  numero_classe: "1",
  statut: "ouvert",
  places: { restantes: 10, capacite: 40, est_liste_attente: false },
  est_complet: false,
  est_mesurable: true,
  seances_ponctuelles: [],
  dates: [],
  ...extra,
});

const CODES = new Map([
  ["C_60105", "60105"],
  ["C_60105A", "60105A"],
  ["C_60600", "60600"],
]);

const rapport = (traces: TraceRecherche[], places = AUCUNES_PLACES) =>
  construireRapportSession(traces, "H2027", places, AUCUN_TITRE, null, MAINTENANT);

describe("rapport de session", () => {
  it("ne compte que les recherches qui visent la session", () => {
    const r = rapport([trace({}), trace({ session_cible: "E2027" })]);
    expect(r.total).toBe(1);
  });

  it("compte une recherche une seule fois par cours, variante anglaise comprise", () => {
    const r = rapport([trace({ cours_proposes: ["60105", "60105A"] })]);
    expect(r.demande).toEqual([
      { code: "60105", titre: null, recherches: 1, places: null, groupes: 0, groupes_complets: 0 },
    ]);
  });

  it("classe les cours du plus au moins demandé", () => {
    const r = rapport([
      trace({ cours_proposes: ["60600", "60105"] }),
      trace({ cours_proposes: ["60105"] }),
    ]);
    expect(r.demande.map((d) => d.code)).toEqual(["60105", "60600"]);
  });

  it("place les capacités publiées à côté de la demande", () => {
    const places = placesParCours([groupe({})], "H2027", CODES);
    const r = rapport([trace({ cours_proposes: ["60105"] })], places);
    expect(r.demande[0]).toMatchObject({ places: 40, groupes: 1 });
  });

  it("donne les bornes des recherches retenues", () => {
    const r = rapport([
      trace({ survenue_le: "2026-10-20T00:00:00Z" }),
      trace({ survenue_le: "2026-10-01T00:00:00Z" }),
    ]);
    expect([r.premiere_recherche, r.derniere_recherche]).toEqual([
      "2026-10-01T00:00:00Z",
      "2026-10-20T00:00:00Z",
    ]);
  });

  it("ne garde que les recherches et les horaires gardés des programmes de la direction", () => {
    const r = construireRapportSession(
      [trace({}), trace({ programme: "maitrise-finance" }), trace({ programme: "dess" })],
      "H2027",
      AUCUNES_PLACES,
      AUCUN_TITRE,
      null,
      MAINTENANT,
      [
        {
          programme: "msc",
          session_cible: "H2027",
          rang: 1,
          survenue_le: MAINTENANT.toISOString(),
        },
        {
          programme: "maitrise-finance",
          session_cible: "H2027",
          rang: 1,
          survenue_le: MAINTENANT.toISOString(),
        },
      ],
      ["msc", "dess", "microprogramme"],
    );
    expect([r.total, r.scenarios_gardes]).toEqual([2, 1]);
  });

  it("reste vide et sans date quand personne n'a cherché cette session", () => {
    const r = rapport([]);
    expect([r.total, r.demande.length, r.premiere_recherche]).toEqual([0, 0, null]);
  });
});

describe("places publiées par cours", () => {
  it("additionne les groupes d'un cours et de sa version anglaise", () => {
    const places = placesParCours(
      [
        groupe({}),
        groupe({
          cours_id: "C_60105A",
          places: { restantes: 10, capacite: 30, est_liste_attente: false },
        }),
      ],
      "H2027",
      CODES,
    );
    expect(places.get("60105")).toEqual({ places: 70, groupes: 2, groupes_complets: 0 });
  });

  it("compte un groupe en liste d'attente comme complet, sans ajouter les places de sa liste", () => {
    const places = placesParCours(
      [
        groupe({}),
        groupe({
          statut: "liste_attente",
          places: { restantes: 5, capacite: 5, est_liste_attente: true },
          est_complet: true,
          est_mesurable: false,
        }),
      ],
      "H2027",
      CODES,
    );
    expect(places.get("60105")).toEqual({ places: 40, groupes: 2, groupes_complets: 1 });
  });

  it("ignore les groupes d'une autre session", () => {
    const places = placesParCours([groupe({ session_id: "A2026" })], "H2027", CODES);
    expect(places.size).toBe(0);
  });

  it("laisse les places inconnues quand HEC n'en publie aucune", () => {
    const places = placesParCours([groupe({ places: null })], "H2027", CODES);
    expect(places.get("60105")).toEqual({ places: null, groupes: 1, groupes_complets: 0 });
  });
});

// S'exécute seulement si les données officielles sont présentes (bun run hec-complet).
const officiels = groupesOfficiels();
const chargement = chargerCatalogue();

describe.skipIf(!officiels || !chargement.estDisponible)(
  "places sur les données officielles",
  () => {
    it("trouve des places publiées pour Hiver 2027", () => {
      const cours = chargement.estDisponible ? chargement.catalogue.cours : [];
      const places = placesParCours(
        officiels?.groupes ?? [],
        "H2027",
        new Map(cours.map((c) => [c.id, c.code])),
      );
      expect([...places.values()].some((p) => (p.places ?? 0) > 0)).toBe(true);
    });
  },
);
