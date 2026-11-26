import { describe, expect, it } from "vitest";
import { chargerCatalogueEtudiant } from "@/server/catalogue/programmes/catalogue-etudiant.server";
import {
  listerProgrammesOfficiels,
  versionPourAdmission,
} from "@/server/catalogue/programmes/charger-programme.server";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { avertissementVersion, recommander } from "@/server/moteur/recommander";
import { profilTest, requeteTest } from "@/test/moteur/fixture";

describe("avertissement de version", () => {
  it("confirme la version quand elle est celle de l'année d'admission", () => {
    expect(avertissementVersion("2026-2027", 2026)).toContain("celle de votre année d'admission");
  });

  it("prévient l'étudiant admis une autre année", () => {
    expect(avertissementVersion("2026-2027", 2024)).toContain("Admis en 2024");
  });

  it("reste général quand l'année est inconnue", () => {
    expect(avertissementVersion("2025-2026", null)).toContain("Admis une autre année ?");
  });
});

// S'exécute seulement si le classeur et les programmes officiels sont générés.
const estDisponible = chargerCatalogue().estDisponible && listerProgrammesOfficiels().length > 0;

describe.skipIf(!estDisponible)("version du programme selon l'année d'admission", () => {
  const msc = (annee: number | null) =>
    chargerCatalogueEtudiant(
      profilTest({ programme: "msc", cheminement: "THESIS", annee_admission: annee }),
    );

  it("garde le classeur (version 2025-2026) pour une admission en 2025", async () => {
    const chargement = await msc(2025);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.catalogue.version_programme.annee_reference).toBe("2025-2026");
  });

  it("prend la structure officielle 2026-2027 pour une admission en 2026", async () => {
    const chargement = await msc(2026);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.catalogue.version_programme.annee_reference).toBe("2026-2027");
    expect(chargement.catalogue.blocs.map((b) => b.nom)).toContain("Mémoire (24 crédits)");
  });

  it("n'applique pas d'office les préalables officiels des programmes IA", async () => {
    const chargement = await msc(2026);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.reglesOfficielles).toEqual([]);
  });

  it("propose un horaire au D.E.S.S. dans sa version officielle", async () => {
    const profil = profilTest({ programme: "dess", cheminement: null, annee_admission: 2026 });
    const chargement = await chargerCatalogueEtudiant(profil);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    const reponse = recommander(chargement.catalogue, [], requeteTest({}, { profil }));
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.avertissements[0]).toContain("celle de votre année d'admission");
  });
});

describe.skipIf(!estDisponible)("version passée lue dans l'archive de hec.ca", () => {
  const charger = (programme: string, parcours: string | null, annee: number | null) =>
    chargerCatalogueEtudiant(
      profilTest({ programme, parcours, cheminement: null, annee_admission: annee }),
    );

  it("donne la structure 2025-2026 à un étudiant admis en 2025", async () => {
    const chargement = await charger("maitrise-finance", "Mémoire", 2025);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.catalogue.version_programme.annee_reference).toBe("2025-2026");
  });

  it("garde la version courante pour une année que l'archive n'a pas", async () => {
    const chargement = await charger("maitrise-finance", "Mémoire", 2023);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.catalogue.version_programme.annee_reference).toBe("2026-2027");
  });

  it("donne la structure 2024-2025 à un étudiant admis en 2024", async () => {
    const chargement = await charger("maitrise-finance", "Mémoire", 2024);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    expect(chargement.catalogue.version_programme.annee_reference).toBe("2024-2025");
  });

  it("garde la version courante pour un programme créé depuis", async () => {
    expect(versionPourAdmission("microprogramme-fiscalite", 2025)).toBe("2026-2027");
  });

  it("garde l'identifiant d'un programme renommé depuis", () => {
    expect(versionPourAdmission("dess-gestion-entrepreneuriat-innovation", 2025)).toBe("2025-2026");
  });

  it("propose un horaire sans conflit dans la version 2025-2026, confirmée à l'étudiant", async () => {
    const profil = profilTest({
      programme: "maitrise-finance",
      parcours: "Projet supervisé",
      cheminement: null,
      annee_admission: 2025,
    });
    const chargement = await chargerCatalogueEtudiant(profil);
    if (!chargement.estDisponible) throw new Error(chargement.raison);
    const reponse = recommander(chargement.catalogue, [], requeteTest({}, { profil }));
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.avertissements[0]).toContain("celle de votre année d'admission");
    for (const scenario of reponse.scenarios) {
      const seances = scenario.cours.map((c) => c.seances);
      seances.forEach((a, i) =>
        seances.slice(i + 1).forEach((b) => expect(groupesSeChevauchent(a, b)).toBe(false)),
      );
    }
  });
});
