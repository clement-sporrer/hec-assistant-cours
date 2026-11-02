import { describe, expect, it } from "vitest";
import type { Cours } from "@/domain/catalogue";
import type { OfficielIa } from "@/domain/horaires";
import { chargerCatalogue, prealablesOfficiels } from "@/server/catalogue/charger-catalogue.server";
import { appliquerOfficielIa } from "@/server/catalogue/officiel-ia";
import { recommander } from "@/server/moteur/recommander";
import { construireClesEquivalence } from "@/server/moteur/admissibilite";
import { catalogueTest, profilTest, requeteTest } from "@/test/moteur/fixture";

const coursAjoute = (code: string): Cours => ({
  id: `C_${code}`,
  code,
  titre: "Cours officiel",
  type: "cours",
  credits: 3,
  langue: code.endsWith("A") ? "en" : "fr",
  categorie: "avance",
  cheminement: "THESIS",
  domaine: null,
  exclu_des_cohortes_des: null,
  note: null,
});

const officiel = (extra: Partial<OfficielIa> = {}): OfficielIa => ({
  source: "test",
  extrait_le: "2026-11-02",
  sessions: [],
  credits: {},
  titres: {},
  groupes: [],
  cours_ajoutes: [coursAjoute("90001"), coursAjoute("90001A")],
  equivalences: [["C_90001", "C_90001A"]],
  prealables: [],
  ...extra,
});

describe("données officielles des programmes IA", () => {
  it("ajoute les cours du programme absents du classeur", () => {
    const catalogue = appliquerOfficielIa(catalogueTest(), officiel());
    expect(catalogue.cours.map((c) => c.id)).toEqual(
      expect.arrayContaining(["C_90001", "C_90001A"]),
    );
  });

  it("ne remplace jamais un cours que le classeur décrit déjà", () => {
    const deja = { ...coursAjoute("10001"), titre: "Autre titre" };
    const catalogue = appliquerOfficielIa(catalogueTest(), officiel({ cours_ajoutes: [deja] }));
    expect(catalogue.cours.filter((c) => c.id === "C_10001").map((c) => c.titre)).not.toContain(
      "Autre titre",
    );
  });

  it("relie la version anglaise déclarée par hec.ca", () => {
    const cle = construireClesEquivalence(appliquerOfficielIa(catalogueTest(), officiel()));
    expect(cle("C_90001A")).toBe(cle("C_90001"));
  });

  it("corrige un titre du classeur par le titre publié", () => {
    const catalogue = appliquerOfficielIa(
      catalogueTest(),
      officiel({ titres: { "10001": "Titre officiel" } }),
    );
    expect(catalogue.cours.find((c) => c.code === "10001")?.titre).toBe("Titre officiel");
  });

  it("ignore une équivalence vers un cours inconnu", () => {
    const catalogue = appliquerOfficielIa(
      catalogueTest(),
      officiel({ equivalences: [["C_10001", "C_99999"]] }),
    );
    expect(catalogue.equivalences.flat()).not.toContain("C_99999");
  });
});

const chargement = chargerCatalogue();

describe.skipIf(!chargement.estDisponible)("catalogue réel avec les données officielles", () => {
  const catalogue = chargement.estDisponible ? chargement.catalogue : null!;

  it("offre MATH 80648A, option du mémoire absente du classeur, à l'hiver 2027", () => {
    expect(catalogue.cours.find((c) => c.code === "80648A")?.cheminement).toBe("THESIS");
    expect(catalogue.groupes.some((g) => g.id === "H2027_80648A_J01")).toBe(true);
  });

  it("place 80648, imposé par un étudiant au mémoire, dans sa version anglaise offerte", () => {
    const reponse = recommander(
      catalogue,
      [],
      requeteTest(
        { cours_imposes: ["C_80648"], langues: ["fr", "en"] },
        { profil: profilTest({ cheminement: "THESIS" }) },
      ),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error(`Statut : ${reponse.statut}`);
    for (const scenario of reponse.scenarios)
      expect(scenario.cours.map((c) => c.code)).toContain("80648A");
  });

  it("propose le préalable officiel de 60105 avec ses alternatives", () => {
    const regle = prealablesOfficiels().find((p) => p.cours === "60105")?.regles[0];
    expect(regle).toEqual({
      cours: "60105",
      type: "prealable",
      requis: "60600",
      alternatives: ["60602", "60619"],
    });
  });

  it("lit « (Co) » comme un cours concomitant, pas un préalable", () => {
    expect(prealablesOfficiels().find((p) => p.cours === "66202")?.regles[0]?.type).toBe(
      "concomitant",
    );
  });

  it("garde non converti un préalable ambigu, avec sa raison", () => {
    const ambigu = prealablesOfficiels().find((p) => p.cours === "70630");
    expect([ambigu?.regles.length, ambigu?.raison]).toEqual([
      0,
      expect.stringContaining("l'un d'eux"),
    ]);
  });
});
