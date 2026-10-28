import { describe, expect, it } from "vitest";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { requeteTest } from "@/test/moteur/fixture";

// S'exécute seulement si data/clean/catalogue.json a été généré localement (bun run catalogue).
const chargement = chargerCatalogue();
const DELAI_MAX_MS = 2000;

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

  it("répond en moins de 2 s pour 6 cours", () => {
    const debut = performance.now();
    recommander(catalogue, [], requeteTest({ nombre_cours: { valeur: 6, imperatif: false } }));
    expect(performance.now() - debut).toBeLessThan(DELAI_MAX_MS);
  });
});
