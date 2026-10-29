import { createServerFn } from "@tanstack/react-start";
import { requeteSchema, type Referentiel, type Reponse } from "@/domain/recommandation";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
import { recommander } from "@/server/moteur/recommander";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";

const MESSAGE_REGLES_INDISPONIBLES =
  "Les règles du programme sont momentanément indisponibles. Réessayez dans un instant.";

export type ResultatReferentiel =
  { estDisponible: true; referentiel: Referentiel } | { estDisponible: false; raison: string };

export const obtenirReferentiel = createServerFn({ method: "GET" }).handler(
  async (): Promise<ResultatReferentiel> => {
    const chargement = chargerCatalogue();
    if (!chargement.estDisponible) return chargement;
    return { estDisponible: true, referentiel: construireReferentiel(chargement.catalogue) };
  },
);

export const obtenirScenarios = createServerFn({ method: "POST" })
  .validator((d: unknown) => requeteSchema.parse(d))
  .handler(async ({ data }): Promise<Reponse> => {
    const chargement = chargerCatalogue();
    if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
    try {
      // Règles relues à chaque demande : une modification de la direction s'applique tout de suite.
      return recommander(chargement.catalogue, await lireRegles(), data);
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles)) throw erreur;
      // Le détail (réponse du stockage) reste dans les journaux du serveur, jamais chez l'étudiant.
      console.error(erreur.message);
      return { statut: "erreur", message: MESSAGE_REGLES_INDISPONIBLES };
    }
  });
