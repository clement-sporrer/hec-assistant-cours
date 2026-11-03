import type { Catalogue } from "@/domain/catalogue";
import type { Regle } from "@/domain/regles";
import { estProgrammeIa, type Profil } from "@/domain/profil";
import { chargerCatalogueActuel } from "@/server/catalogue/catalogue-actuel.server";
import {
  chargerProgrammeOfficiel,
  ErreurProgramme,
} from "@/server/catalogue/programmes/charger-programme.server";
import {
  catalogueDuParcours,
  catalogueDuProgrammeEntier,
  trouverParcours,
} from "@/server/catalogue/programmes/vers-catalogue";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { reglesOfficielles } from "@/server/regles/regles-officielles";

export type ChargementEtudiant =
  | { estDisponible: true; catalogue: Catalogue; reglesOfficielles: Regle[] }
  | { estDisponible: false; raison: string };

// Le catalogue de l'étudiant, et rien d'autre : le classeur pour les programmes en intelligence d'affaires,
// sinon le seul fichier de son programme, découpé à son parcours, avec les préalables officiels.
export async function chargerCatalogueEtudiant(
  profil: Pick<Profil, "programme" | "parcours">,
): Promise<ChargementEtudiant> {
  if (estProgrammeIa(profil.programme)) {
    const chargement = await chargerCatalogueActuel();
    return chargement.estDisponible ? { ...chargement, reglesOfficielles: [] } : chargement;
  }
  try {
    const programme = await chargerProgrammeOfficiel(profil.programme);
    const parcours = trouverParcours(programme, profil.parcours);
    if (!parcours) {
      const noms = programme.parcours.map((p) => p.nom).join(", ");
      return { estDisponible: false, raison: `Choisissez votre parcours : ${noms}.` };
    }
    return {
      estDisponible: true,
      catalogue: catalogueDuParcours(programme, parcours),
      reglesOfficielles: reglesOfficielles(programme),
    };
  } catch (erreur) {
    if (erreur instanceof ErreurProgramme) return { estDisponible: false, raison: erreur.message };
    throw erreur;
  }
}

export type ChargementProgramme =
  { estDisponible: true; catalogue: Catalogue } | { estDisponible: false; raison: string };

// Tous les cours du programme, tous parcours réunis : la liste à cocher et la lecture du relevé.
export async function chargerCatalogueDuProgramme(programme: string): Promise<ChargementProgramme> {
  if (estProgrammeIa(programme)) return chargerCatalogue();
  try {
    return {
      estDisponible: true,
      catalogue: catalogueDuProgrammeEntier(await chargerProgrammeOfficiel(programme)),
    };
  } catch (erreur) {
    if (erreur instanceof ErreurProgramme) return { estDisponible: false, raison: erreur.message };
    throw erreur;
  }
}
