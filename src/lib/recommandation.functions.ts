import { createServerFn } from "@tanstack/react-start";
import { requeteSchema, type Referentiel, type Reponse } from "@/domain/recommandation";
import { chargerCatalogueActuel } from "@/server/catalogue/catalogue-actuel.server";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
import { recommanderAvecTrace } from "@/server/moteur/recommander";
import { ErreurDepotHoraires } from "@/server/horaires/depot-horaires.server";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";
import { depotTraces } from "@/server/statistiques/depot-traces.server";
import { construireTrace } from "@/server/statistiques/trace";

const MESSAGE_DONNEES_INDISPONIBLES =
  "Les règles ou les horaires du programme sont momentanément indisponibles. Réessayez dans un instant.";

export type ResultatReferentiel =
  { estDisponible: true; referentiel: Referentiel } | { estDisponible: false; raison: string };

export const obtenirReferentiel = createServerFn({ method: "GET" }).handler(
  async (): Promise<ResultatReferentiel> => {
    const chargement = chargerCatalogue();
    if (!chargement.estDisponible) return chargement;
    return { estDisponible: true, referentiel: construireReferentiel(chargement.catalogue) };
  },
);

// Une trace qui ne s'écrit pas ne doit jamais priver l'étudiant de sa réponse.
async function tracer(...args: Parameters<typeof construireTrace>) {
  try {
    await depotTraces.enregistrer(construireTrace(...args));
  } catch (erreur) {
    console.error(`Trace anonyme non enregistrée : ${String(erreur)}`);
  }
}

export const obtenirScenarios = createServerFn({ method: "POST" })
  .validator((d: unknown) => requeteSchema.parse(d))
  .handler(async ({ data }): Promise<Reponse> => {
    try {
      // Règles et horaires relus à chaque demande : une modification de la direction s'applique tout de suite.
      const [chargement, regles] = await Promise.all([chargerCatalogueActuel(), lireRegles()]);
      if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
      const { reponse, coursRetenusParRegles } = recommanderAvecTrace(
        chargement.catalogue,
        regles,
        data,
      );
      await tracer(data, reponse, coursRetenusParRegles, new Date());
      return reponse;
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      // Le détail (réponse du stockage) reste dans les journaux du serveur, jamais chez l'étudiant.
      console.error(erreur.message);
      return { statut: "erreur", message: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });
