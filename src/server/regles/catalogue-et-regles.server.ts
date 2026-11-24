import type { Catalogue } from "@/domain/catalogue";
import { porteeDuProgramme, type Regle } from "@/domain/direction/regles";
import {
  chargerCatalogueEtudiant,
  type ProfilVersion,
} from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";
import { reglesApplicables } from "@/server/regles/regles-officielles";
import { MESSAGE_DONNEES_INDISPONIBLES } from "@/lib/erreurs";

export type CatalogueEtRegles =
  | { estDisponible: true; catalogue: Catalogue; regles: Regle[] }
  | { estDisponible: false; raison: string };

// Ce que lisent la recherche, l'ajustement et le bilan : le catalogue de l'étudiant et les règles qui le visent,
// relues à chaque demande pour qu'une modification de la direction s'applique tout de suite.
// Un stockage des règles illisible donne un message neutre ; le détail reste dans les journaux du serveur.
export async function chargerCatalogueEtRegles(profil: ProfilVersion): Promise<CatalogueEtRegles> {
  try {
    const [chargement, regles] = await Promise.all([
      chargerCatalogueEtudiant(profil),
      lireRegles(),
    ]);
    if (!chargement.estDisponible) return chargement;
    return {
      estDisponible: true,
      catalogue: chargement.catalogue,
      regles: reglesApplicables(
        regles,
        chargement.reglesOfficielles,
        porteeDuProgramme(profil.programme),
      ),
    };
  } catch (erreur) {
    if (!(erreur instanceof ErreurDepotRegles)) throw erreur;
    console.error(erreur.message);
    return { estDisponible: false, raison: MESSAGE_DONNEES_INDISPONIBLES };
  }
}
