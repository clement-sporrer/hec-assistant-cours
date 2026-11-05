import { describe, expect, it } from "vitest";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";
import { profilTest, requeteTest } from "@/test/moteur/fixture";

// S'exécute seulement si data/clean/catalogue.json a été généré localement (bun run catalogue).
const chargement = chargerCatalogue();
const DELAI_MAX_MS = 2000;
const ESSAIS_DELAI = 3;

describe.skipIf(!chargement.estDisponible)("moteur sur le catalogue réel", () => {
  const catalogue = chargement.estDisponible ? chargement.catalogue : null!;

  it.each(["H2027", "E2027", "A2027"])("propose des scénarios sans conflit pour %s", (session) => {
    const reponse = recommander(catalogue, [], requeteTest({}, { session_cible: session }));
    expect(reponse.statut).toBe("scenarios_disponibles");
    if (reponse.statut !== "scenarios_disponibles") return;
    for (const scenario of reponse.scenarios) {
      const seances = scenario.cours.map((c) => c.seances);
      seances.forEach((a, i) =>
        seances.slice(i + 1).forEach((b) => expect(groupesSeChevauchent(a, b)).toBe(false)),
      );
    }
  });

  it.each(["dess", "microprogramme"] as const)(
    "propose des scénarios du %s avec ses seuls cours",
    (programme) => {
      const profil = profilTest({ programme, cheminement: null });
      const reponse = recommander(catalogue, [], requeteTest({}, { profil }));
      expect(reponse.statut).toBe("scenarios_disponibles");
      if (reponse.statut !== "scenarios_disponibles") return;
      const vue = catalogueDuProgramme(catalogue, programme);
      for (const c of reponse.scenarios.flatMap((s) => s.cours))
        expect(vue.cours.map((v) => v.id)).toContain(c.id);
    },
  );

  it("relie chaque cours anglais (code en A) à sa version française", () => {
    const codes = new Set(catalogue.cours.map((c) => c.code));
    const liees = new Set(catalogue.equivalences.map((paire) => [...paire].sort().join("|")));
    const variantes = [...codes].filter(
      (code) => code.endsWith("A") && codes.has(code.slice(0, -1)),
    );
    for (const code of variantes)
      expect(liees, `${code} sans lien vers ${code.slice(0, -1)}`).toContain(
        [`C_${code.slice(0, -1)}`, `C_${code}`].sort().join("|"),
      );
  });

  it("ne propose plus rien au mémoire quand les cours couvrent déjà les 45 crédits", () => {
    // 21 crédits de cours faits + 24 gardés pour le mémoire = 45 ; 20712 (préparation) ne compte pas.
    const faits = ["60105", "60401", "60600", "60602", "60619", "60701", "20712", "60110"];
    const profil = profilTest({ cheminement: "THESIS", cours_reussis: faits.map((c) => `C_${c}`) });
    const reponse = recommander(catalogue, [], requeteTest({}, { profil }));
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    expect(reponse.blocages[0]?.cause).toContain("45 crédits du programme");
  });

  it("ne met jamais un cours et sa version anglaise dans le même scénario", () => {
    const soirs = [1, 2, 3, 4, 5].map((jour_iso) => ({
      jour_iso,
      debut: "18:45",
      fin: "21:45",
      niveau: "indisponible" as const,
    }));
    const faits = ["60105", "60401", "60600", "60602", "60619", "60701", "20712", "60110"];
    const profil = profilTest({
      cheminement: "PROJECT",
      cours_reussis: faits.map((c) => `C_${c}`),
    });
    const reponse = recommander(
      catalogue,
      [],
      requeteTest(
        { nombre_cours: { valeur: 2, imperatif: false }, plages_interdites: soirs },
        { profil },
      ),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error(`Statut : ${reponse.statut}`);
    for (const scenario of reponse.scenarios) {
      const bases = scenario.cours.map((c) => c.code.replace(/A$/, ""));
      expect(new Set(bases).size).toBe(bases.length);
    }
  });

  it("répond en moins de 2 s pour 6 cours", () => {
    // Le meilleur de plusieurs essais : une machine de test chargée par d'autres fichiers ralentit un essai, pas le moteur.
    const durees = Array.from({ length: ESSAIS_DELAI }, () => {
      const debut = performance.now();
      recommander(catalogue, [], requeteTest({ nombre_cours: { valeur: 6, imperatif: false } }));
      return performance.now() - debut;
    });
    expect(Math.min(...durees)).toBeLessThan(DELAI_MAX_MS);
  });
});
