import { describe, expect, it } from "vitest";
import type { CoursPropose, Scenario, SessionResolue } from "@/domain/etudiant/recommandation";
import { scenarioEnTexte } from "@/lib/texte/scenario-texte";

const cours = (extra: Partial<CoursPropose> = {}): CoursPropose => ({
  id: "C_60105",
  code: "60105",
  titre: "Analyse des bases de données en marketing",
  credits: null,
  categorie: "obligatoire_specialisation",
  langue: "fr",
  groupe: "2",
  groupe_id: "H2027_60105_2",
  lieu: null,
  seances: [{ jour_iso: 4, debut: "12:00", fin: "15:00" }],
  groupes: [],
  raisons: [],
  remarques: [],
  alerte_report: null,
  ...extra,
});

const scenario = (liste: CoursPropose[]): Scenario => ({
  rang: 1,
  score: 0,
  cours: liste,
  credits_total: null,
  credits_par_bloc: {},
});

const session = (estSimule: boolean): SessionResolue => ({
  id: "H2027",
  libelle: "Hiver 2027",
  saison: "hiver",
  est_horaire_simule: estSimule,
  session_source: { id: "H2026", libelle: "Hiver 2026" },
});

describe("scenarioEnTexte", () => {
  it("liste chaque cours avec son code, son groupe et ses séances", () => {
    const texte = scenarioEnTexte(scenario([cours()]), "A", session(false));
    expect(texte).toContain(
      "- 60105 Analyse des bases de données en marketing, groupe 2 : Jeudi 12:00 à 15:00",
    );
  });

  it("signale un horaire estimé d'après une session antérieure", () => {
    const texte = scenarioEnTexte(scenario([cours()]), "B", session(true));
    expect(texte.split("\n")[0]).toBe("Horaire B, Hiver 2027 (horaire estimé d'après Hiver 2026)");
  });

  it("omet le groupe quand il est inconnu", () => {
    const texte = scenarioEnTexte(scenario([cours({ groupe: null })]), "A", session(false));
    expect(texte).toContain("marketing : Jeudi");
  });
});
