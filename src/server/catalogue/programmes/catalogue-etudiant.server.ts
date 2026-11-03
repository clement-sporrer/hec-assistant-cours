import type { Catalogue } from "@/domain/catalogue";
import type { Regle } from "@/domain/regles";
import { estProgrammeIa, type Profil, type ProgrammeIa } from "@/domain/profil";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";
import { estVersionOfficielle } from "@/data/programmes";
import { codeDeBase } from "@/data/etiquettes";
import { chargerCatalogueActuel } from "@/server/catalogue/catalogue-actuel.server";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import {
  chargerProgrammeOfficiel,
  ErreurProgramme,
} from "@/server/catalogue/programmes/charger-programme.server";
import { IA_PAR_ID_OFFICIEL } from "@/server/catalogue/programmes/choix-programmes";
import {
  catalogueDuParcours,
  catalogueDuProgrammeEntier,
  trouverParcours,
} from "@/server/catalogue/programmes/vers-catalogue";
import { reglesOfficielles } from "@/server/regles/regles-officielles";

export type ChargementEtudiant =
  | { estDisponible: true; catalogue: Catalogue; reglesOfficielles: Regle[] }
  | { estDisponible: false; raison: string };

export type ChargementProgramme =
  { estDisponible: true; catalogue: Catalogue } | { estDisponible: false; raison: string };

type ProfilVersion = Pick<Profil, "programme" | "parcours" | "cheminement" | "annee_admission">;

const ID_OFFICIEL_PAR_IA = Object.fromEntries(
  Object.entries(IA_PAR_ID_OFFICIEL).map(([id, ia]) => [ia, id]),
) as Record<ProgrammeIa, string>;

// Les programmes IA suivent le classeur (version 2025-2026) jusqu'à la cohorte qui a la structure publiée sur hec.ca.
const suitLeClasseur = (profil: Pick<Profil, "programme" | "annee_admission">) =>
  estProgrammeIa(profil.programme) && !estVersionOfficielle(profil.annee_admission);

// La page officielle d'un programme IA, ou celle du programme lui-même.
const idOfficiel = (programme: string) =>
  estProgrammeIa(programme) ? ID_OFFICIEL_PAR_IA[programme] : programme;

// Les domaines d'intérêt n'existent que dans le classeur : on les reporte, par code, sur la structure officielle.
function avecDomainesDuClasseur(catalogue: Catalogue): Catalogue {
  const classeur = chargerCatalogue();
  if (!classeur.estDisponible) return catalogue;
  const domaines = new Map(classeur.catalogue.cours.map((c) => [codeDeBase(c.code), c.domaine]));
  return {
    ...catalogue,
    cours: catalogue.cours.map((c) => ({
      ...c,
      domaine: domaines.get(codeDeBase(c.code)) ?? null,
    })),
  };
}

async function avecProgrammeOfficiel<T>(
  programme: string,
  lire: (officiel: Awaited<ReturnType<typeof chargerProgrammeOfficiel>>) => T,
): Promise<T | { estDisponible: false; raison: string }> {
  try {
    return lire(await chargerProgrammeOfficiel(idOfficiel(programme)));
  } catch (erreur) {
    if (erreur instanceof ErreurProgramme) return { estDisponible: false, raison: erreur.message };
    throw erreur;
  }
}

// Le catalogue de l'étudiant, et rien d'autre : la version du programme de son année d'admission, découpée à son
// parcours. Les préalables officiels ne s'appliquent d'office qu'hors des programmes IA, dont la direction les valide.
export async function chargerCatalogueEtudiant(profil: ProfilVersion): Promise<ChargementEtudiant> {
  if (suitLeClasseur(profil)) {
    const chargement = await chargerCatalogueActuel();
    return chargement.estDisponible ? { ...chargement, reglesOfficielles: [] } : chargement;
  }
  const estIa = estProgrammeIa(profil.programme);
  const nomParcours =
    estIa && profil.cheminement ? LIBELLE_CHEMINEMENT[profil.cheminement] : profil.parcours;
  return avecProgrammeOfficiel(profil.programme, (officiel): ChargementEtudiant => {
    const parcours = trouverParcours(officiel, nomParcours);
    if (!parcours) {
      const noms = officiel.parcours.map((p) => p.nom).join(", ");
      return { estDisponible: false, raison: `Choisissez votre parcours : ${noms}.` };
    }
    const catalogue = catalogueDuParcours(officiel, parcours);
    return estIa
      ? { estDisponible: true, catalogue: avecDomainesDuClasseur(catalogue), reglesOfficielles: [] }
      : { estDisponible: true, catalogue, reglesOfficielles: reglesOfficielles(officiel) };
  });
}

// Tous les cours du programme, tous parcours réunis, dans la version de l'année d'admission :
// la liste à cocher et la lecture du relevé.
export async function chargerCatalogueDuProgramme(
  programme: string,
  annee_admission: number | null = null,
): Promise<ChargementProgramme> {
  if (suitLeClasseur({ programme, annee_admission })) return chargerCatalogue();
  return avecProgrammeOfficiel(programme, (officiel): ChargementProgramme => {
    const catalogue = catalogueDuProgrammeEntier(officiel);
    return {
      estDisponible: true,
      catalogue: estProgrammeIa(programme) ? avecDomainesDuClasseur(catalogue) : catalogue,
    };
  });
}
