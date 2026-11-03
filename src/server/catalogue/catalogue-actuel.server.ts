import {
  chargerCatalogue,
  type ChargementCatalogue,
} from "@/server/catalogue/charger-catalogue.server";
import { lireHorairesImportes } from "@/server/horaires/depot-horaires.server";
import { fusionnerHoraires } from "@/server/horaires/fusionner";

// Catalogue versionné plus les horaires publiés par la direction, relus à chaque demande :
// une session importée s'applique tout de suite, sans redéploiement.
export async function chargerCatalogueActuel(): Promise<ChargementCatalogue> {
  const chargement = chargerCatalogue();
  if (!chargement.estDisponible) return chargement;
  return {
    estDisponible: true,
    catalogue: fusionnerHoraires(chargement.catalogue, await lireHorairesImportes()),
  };
}
