import { describe, expect, it } from "vitest";
import type { ProgrammeOfficiel } from "@/domain/programmes";
import {
  chargerProgrammeOfficiel,
  listerProgrammesDeLaVersion,
} from "@/server/catalogue/programmes/charger-programme.server";
import { catalogueDuParcours, trouverParcours } from "@/server/catalogue/programmes/vers-catalogue";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { reglesApplicables, reglesOfficielles } from "@/server/regles/regles-officielles";
import { profilTest, regleTest, requeteTest } from "@/test/moteur/fixture";

const groupe = (cours: string, jour: number) => ({
  id: `H2027_${cours}_A01`,
  cours_id: `C_${cours}`,
  session_id: "H2027",
  numero: "A01",
  est_provisoire: false,
  seances: [{ jour_iso: jour, debut: "08:30", fin: "11:30" }],
  numero_classe: "1",
  statut: "ouvert" as const,
  places: null,
  est_complet: false,
  est_mesurable: false,
  seances_ponctuelles: [],
  dates: [],
});

const programmeTest = (extra: Partial<ProgrammeOfficiel> = {}): ProgrammeOfficiel => ({
  id: "dess-test",
  titre: "D.E.S.S. de test",
  type: "dess",
  version: "2026-2027",
  url: "https://www.hec.ca/programmes/dess/dess-test",
  credits_total: 15,
  source: "test",
  extrait_le: "2026-11-02",
  parcours: [
    {
      nom: null,
      blocs: [
        {
          id: "obligatoires",
          nom: "2 cours obligatoires (6 crédits)",
          nature: "obligatoire_programme",
          nature_source: "titre",
          credits_min: 6,
          credits_max: 6,
          codes: ["11111", "22222"],
        },
        {
          id: "options",
          nom: "1 cours à option (3 crédits)",
          nature: "option_specialisation",
          nature_source: "titre",
          credits_min: 3,
          credits_max: 3,
          codes: ["33333", "44444"],
        },
        {
          id: "stage",
          nom: "Stage (6 crédits)",
          nature: "activite",
          nature_source: "titre",
          credits_min: 6,
          credits_max: 6,
          codes: ["55555"],
        },
      ],
    },
  ],
  cours: [
    { code: "11111", titre: "Obligatoire 1", credits: 3, langue: "fr" },
    { code: "22222", titre: "Obligatoire 2", credits: 3, langue: "fr" },
    { code: "33333", titre: "Option 1", credits: 3, langue: "fr" },
    { code: "33333A", titre: "Option 1 (EN)", credits: 3, langue: "en" },
    { code: "44444", titre: "Option 2", credits: 3, langue: "fr" },
    { code: "55555", titre: "Stage", credits: 6, langue: "fr" },
  ],
  equivalences: [["33333", "33333A"]],
  sessions: [{ id: "H2027", premiere_seance: "2027-01-07", derniere_seance: "2027-04-16" }],
  groupes: [groupe("11111", 1), groupe("22222", 2), groupe("33333", 3), groupe("44444", 4)],
  prealables: [],
  ...extra,
});

const parcoursUnique = (p: ProgrammeOfficiel) => trouverParcours(p, null)!;
const requeteProgramme = (nombre: number) =>
  requeteTest(
    { nombre_cours: { valeur: nombre, imperatif: false } },
    { profil: profilTest({ programme: "dess-test", cheminement: null }) },
  );

describe("catalogue d'un programme officiel", () => {
  it("donne à chaque bloc sa propre catégorie, lue par sa nature", () => {
    const catalogue = catalogueDuParcours(programmeTest(), parcoursUnique(programmeTest()));
    expect(catalogue.blocs.map((b) => b.categorie)).toEqual([
      "obligatoire_programme:obligatoires",
      "option_specialisation:options",
      "activite:stage",
    ]);
  });

  it("garde la version anglaise d'un cours dans son bloc, comme équivalence", () => {
    const catalogue = catalogueDuParcours(programmeTest(), parcoursUnique(programmeTest()));
    expect(catalogue.equivalences).toEqual([["C_33333", "C_33333A"]]);
    expect(catalogue.cours.find((c) => c.code === "33333A")?.categorie).toBe(
      "option_specialisation:options",
    );
  });

  it("ne planifie jamais une activité comme un stage", () => {
    const catalogue = catalogueDuParcours(programmeTest(), parcoursUnique(programmeTest()));
    expect(catalogue.cours.find((c) => c.code === "55555")?.type).toBe("activite_recherche");
  });

  it("propose d'abord les obligatoires, puis une seule option du bloc à option", () => {
    const programme = programmeTest();
    const reponse = recommander(
      catalogueDuParcours(programme, parcoursUnique(programme)),
      [],
      requeteProgramme(4),
    );
    expect(reponse.statut).toBe("scenarios_disponibles");
    if (reponse.statut !== "scenarios_disponibles") return;
    const codes = reponse.scenarios[0]!.cours.map((c) => c.code).sort();
    expect(codes).toHaveLength(3);
    expect(codes.slice(0, 2)).toEqual(["11111", "22222"]);
  });

  it("nomme les blocs de la progression par leur titre officiel", () => {
    const programme = programmeTest();
    const reponse = recommander(
      catalogueDuParcours(programme, parcoursUnique(programme)),
      [],
      requeteProgramme(3),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.contexte.blocs.map((b) => b.nom)).toEqual([
      "2 cours obligatoires (6 crédits)",
      "1 cours à option (3 crédits)",
    ]);
  });

  it("ne dépasse jamais le total de crédits du programme", () => {
    // 15 crédits : 6 faits, 6 gardés pour le stage, il reste 3 crédits, donc un seul cours.
    const programme = programmeTest();
    const profil = profilTest({
      programme: "dess-test",
      cheminement: null,
      cours_reussis: ["C_11111", "C_22222"],
    });
    const reponse = recommander(catalogueDuParcours(programme, parcoursUnique(programme)), [], {
      ...requeteProgramme(3),
      profil,
    });
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.scenarios.every((s) => s.cours.length === 1)).toBe(true);
  });

  it("ne laisse pas des options prendre les crédits qui manquent aux obligatoires", () => {
    // Bloc à option sans maximum publié : seul le total du programme le limite.
    const base = programmeTest();
    const parcours = base.parcours[0]!;
    const programme = programmeTest({
      parcours: [
        {
          ...parcours,
          blocs: parcours.blocs.map((b) => (b.id === "options" ? { ...b, credits_max: null } : b)),
        },
      ],
    });
    const requete = requeteProgramme(3);
    const reponse = recommander(catalogueDuParcours(programme, parcoursUnique(programme)), [], {
      ...requete,
      preferences: { ...requete.preferences, cours_exclus: ["C_22222"] },
    });
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    // 15 crédits, 6 gardés pour le stage, 6 dus aux obligatoires : une seule option possible.
    for (const scenario of reponse.scenarios)
      expect(
        scenario.cours.filter((c) => c.code.startsWith("3") || c.code.startsWith("4")),
      ).toHaveLength(1);
  });

  it("dit que le programme est complet quand il ne reste aucun crédit de cours", () => {
    const programme = programmeTest();
    const profil = profilTest({
      programme: "dess-test",
      cheminement: null,
      cours_reussis: ["C_11111", "C_22222", "C_33333"],
    });
    const reponse = recommander(catalogueDuParcours(programme, parcoursUnique(programme)), [], {
      ...requeteProgramme(3),
      profil,
    });
    if (reponse.statut !== "aucune_solution") throw new Error(reponse.statut);
    expect(reponse.blocages[0]?.cause).toContain("15 crédits du programme");
    expect(reponse.blocages[0]?.details).toContain(
      "6 crédits gardés pour le mémoire, le projet ou le stage",
    );
  });

  it("nomme la version du programme dont viennent les exigences", () => {
    const programme = programmeTest();
    const reponse = recommander(
      catalogueDuParcours(programme, parcoursUnique(programme)),
      [],
      requeteProgramme(3),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.avertissements[0]).toContain("version 2026-2027");
  });

  it("exige le choix du parcours quand le programme en publie plusieurs", () => {
    const deux = programmeTest({
      parcours: [
        { nom: "Mémoire", blocs: [] },
        { nom: "Stage", blocs: [] },
      ],
    });
    expect(trouverParcours(deux, null)).toBeNull();
    expect(trouverParcours(deux, "Stage")?.nom).toBe("Stage");
  });
});

describe("préalables officiels", () => {
  const prealable = (raison: string | null) => ({
    cours: "22222",
    texte: "MATH 11111",
    regles: [{ cours: "22222", type: "prealable" as const, requis: "11111", alternatives: [] }],
    raison,
    source: "https://www.hec.ca",
  });

  it("s'appliquent d'office quand la phrase publiée est sans ambiguïté", () => {
    const regles = reglesOfficielles(programmeTest({ prealables: [prealable(null)] }));
    expect(regles.map((r) => [r.cours, r.requis, r.est_active])).toEqual([
      ["22222", "11111", true],
    ]);
  });

  it("ne s'appliquent pas quand une partie de la phrase n'a pas pu être convertie", () => {
    const regles = reglesOfficielles(
      programmeTest({ prealables: [prealable("codes hors du catalogue ignorés : 99999")] }),
    );
    expect(regles).toEqual([]);
  });

  it("cèdent la place à une règle de la direction sur le même lien", () => {
    const programme = programmeTest({ prealables: [prealable(null)] });
    const [officielle] = reglesOfficielles(programme);
    const desactivee = {
      ...officielle!,
      id: "00000000-0000-4000-8000-000000000009",
      est_active: false,
    };
    const appliquees = reglesApplicables([desactivee], reglesOfficielles(programme), programme.id);
    expect(appliquees.map((r) => [r.id, r.est_active])).toEqual([[desactivee.id, false]]);
  });

  it("n'appliquent que les règles de la direction du programme visé", () => {
    const programme = programmeTest();
    const autre = regleTest({ programme: "autre-programme" });
    expect(reglesApplicables([autre], [], programme.id)).toEqual([]);
  });

  it("gardent le même identifiant d'une collecte à l'autre", () => {
    const programme = programmeTest({ prealables: [prealable(null)] });
    expect(reglesOfficielles(programme)[0]?.id).toBe(reglesOfficielles(programme)[0]?.id);
  });

  it("retirent le cours tant que le préalable n'est pas réussi", () => {
    const programme = programmeTest({ prealables: [prealable(null)] });
    const reponse = recommander(
      catalogueDuParcours(programme, parcoursUnique(programme)),
      reglesOfficielles(programme),
      requeteProgramme(3),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.scenarios.flatMap((s) => s.cours.map((c) => c.code))).not.toContain("22222");
  });
});

// S'exécute seulement si les programmes officiels ont été générés (bun run hec-complet) : la version courante,
// puis les versions passées lues dans l'archive de hec.ca.
describe.each(["2026-2027", "2025-2026", "2024-2025"])(
  "moteur sur tous les programmes officiels %s",
  (version) => {
    const programmes = listerProgrammesDeLaVersion(version);

    it.skipIf(programmes.length === 0)(
      "lit chaque fichier et lance une recherche sans conflit pour chaque parcours",
      async () => {
        let recherches = 0;
        for (const resume of programmes) {
          const programme = await chargerProgrammeOfficiel(resume.id, version);
          for (const parcours of programme.parcours) {
            const catalogue = catalogueDuParcours(programme, parcours);
            const reponse = recommander(catalogue, reglesOfficielles(programme), {
              ...requeteProgramme(3),
              profil: profilTest({
                programme: resume.id,
                cheminement: null,
                parcours: parcours.nom,
              }),
            });
            recherches += 1;
            // Seule erreur admise : le programme ne publie aucun groupe à l'hiver.
            if (reponse.statut === "erreur") {
              const aDesGroupesHiver = catalogue.groupes.some((g) => g.session_id.startsWith("H"));
              expect(aDesGroupesHiver, `${resume.id} / ${parcours.nom} : ${reponse.message}`).toBe(
                false,
              );
              continue;
            }
            if (reponse.statut !== "scenarios_disponibles") continue;
            for (const scenario of reponse.scenarios) {
              const seances = scenario.cours.map((c) => c.seances);
              seances.forEach((a, i) =>
                seances.slice(i + 1).forEach((b) => expect(groupesSeChevauchent(a, b)).toBe(false)),
              );
            }
          }
        }
        expect(recherches).toBeGreaterThanOrEqual(programmes.length);
      },
      60_000,
    );
  },
);
