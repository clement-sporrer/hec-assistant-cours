import { describe, expect, it } from "vitest";
import type { Catalogue, Cours } from "@/domain/catalogue";
import { profilSchema } from "@/domain/etudiant/profil";
import type { Reponse } from "@/domain/etudiant/recommandation";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, profilTest, requeteTest } from "@/test/moteur/fixture";

// Catalogue de test avec les vrais codes du microprogramme et du D.E.S.S., plus un cours de M. Sc. seulement.
const cours = (code: string, categorie: string): Cours => ({
  id: `C_${code}`,
  code,
  titre: `Cours ${code}`,
  type: "cours",
  credits: null,
  langue: code.endsWith("A") ? "en" : "fr",
  categorie,
  cheminement: null,
  exclu_des_cohortes_des: null,
  note: null,
});

const JOURS_PAR_CODE: Record<string, number> = {
  "60105": 1,
  "60600": 2,
  "60602": 3,
  "60619": 4,
  "60613": 4,
  "60701": 5,
  "60771": 5,
  "60401": 1,
};

function catalogueProgrammes(): Catalogue {
  const base = catalogueTest();
  const codes = Object.keys(JOURS_PAR_CODE);
  return {
    ...base,
    cours: [
      ...codes.map((c) =>
        cours(c, c === "60401" ? "obligatoire_programme" : "obligatoire_specialisation"),
      ),
      cours("60629A", "option_specialisation"),
    ],
    equivalences: [],
    groupes: codes.map((code, i) => ({
      id: `H2026_${code}`,
      cours_id: `C_${code}`,
      session_id: "H2026",
      numero: "1",
      est_provisoire: true,
      seances: [
        {
          jour_iso: JOURS_PAR_CODE[code]!,
          debut: i % 2 ? "08:30" : "12:00",
          fin: i % 2 ? "11:30" : "15:00",
        },
      ],
    })),
  };
}

function idsProposes(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles")
    throw new Error(`Statut inattendu : ${reponse.statut}`);
  return reponse.scenarios.flatMap((s) => s.cours.map((c) => c.id));
}

const requeteProgramme = (programme: "dess" | "microprogramme", cours_reussis: string[] = []) =>
  requeteTest(
    { nombre_cours: { valeur: 5, imperatif: false } },
    { profil: profilTest({ programme, cheminement: null, cours_reussis }) },
  );

describe("programmes : vue du catalogue", () => {
  it("ne garde au microprogramme que ses cours, rangés dans ses blocs", () => {
    const vue = catalogueDuProgramme(catalogueProgrammes(), "microprogramme");
    const categories = Object.fromEntries(vue.cours.map((c) => [c.code, c.categorie]));
    expect(categories).toEqual({
      "60105": "obligatoire_specialisation",
      "60600": "obligatoire_specialisation",
      "60602": "obligatoire_specialisation",
      "60619": "option_bloc_1",
      "60613": "option_bloc_1",
      "60701": "option_bloc_2",
      "60771": "option_bloc_2",
    });
  });

  it("garde la variante anglaise d'un cours du D.E.S.S.", () => {
    const vue = catalogueDuProgramme(catalogueProgrammes(), "dess");
    expect(vue.cours.map((c) => c.code)).toContain("60629A");
  });

  it("laisse les cours de la M. Sc. intacts et pose son total de 45 crédits", () => {
    const catalogue = catalogueProgrammes();
    const vue = catalogueDuProgramme(catalogue, "msc");
    expect([vue.cours, vue.credits_programme]).toEqual([catalogue.cours, 45]);
  });
});

describe("programmes : recommandation", () => {
  it("ne propose jamais au D.E.S.S. un cours réservé à la M. Sc.", () => {
    const reponse = recommander(catalogueProgrammes(), [], requeteProgramme("dess"));
    expect(idsProposes(reponse)).not.toContain("C_60401");
  });

  it("ne propose qu'un cours par bloc à option du microprogramme", () => {
    const reponse = recommander(catalogueProgrammes(), [], requeteProgramme("microprogramme"));
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    for (const scenario of reponse.scenarios) {
      const bloc1 = scenario.cours.filter((c) => c.categorie === "option_bloc_1");
      expect(bloc1.length).toBeLessThanOrEqual(1);
    }
  });

  it("ferme un bloc à option du microprogramme une fois son cours réussi", () => {
    const reponse = recommander(
      catalogueProgrammes(),
      [],
      requeteProgramme("microprogramme", ["C_60619"]),
    );
    expect(idsProposes(reponse)).not.toContain("C_60613");
  });

  it("prévient au D.E.S.S. que le cours au choix n'est pas proposé", () => {
    const reponse = recommander(catalogueProgrammes(), [], requeteProgramme("dess"));
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.avertissements.join(" ")).toContain("cours au choix");
  });

  it("exige un cheminement à la M. Sc. seulement", () => {
    const sansCheminement = profilTest({ cheminement: null });
    expect(profilSchema.safeParse(sansCheminement).success).toBe(false);
    expect(profilSchema.safeParse({ ...sansCheminement, programme: "dess" }).success).toBe(true);
  });
});
