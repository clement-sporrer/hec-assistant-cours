import { catalogueSchema, type Catalogue } from "@/domain/catalogue";
import { officielIaSchema, type HorairesHec, type PrealableOfficiel } from "@/domain/horaires";
import { appliquerOfficielIa } from "@/server/catalogue/officiel-ia";

// Le catalogue est généré localement (scripts/catalogue/importer_catalogue.py), les données officielles des programmes IA par
// scripts/collecte/construire_officiel_ia.py. import.meta.glob renvoie {} si un fichier est absent : le build passe,
// l'app répond « non configuré » sans catalogue, et garde le seul classeur sans données officielles.
const fichiers = import.meta.glob<unknown>(
  ["/data/clean/catalogue.json", "/data/clean/officiel-ia.json"],
  { eager: true, import: "default" },
);
const CHEMIN_CATALOGUE = "/data/clean/catalogue.json";
const CHEMIN_OFFICIEL = "/data/clean/officiel-ia.json";

export type ChargementCatalogue =
  { estDisponible: true; catalogue: Catalogue } | { estDisponible: false; raison: string };

let cache: ChargementCatalogue | null = null;

const raisonInvalide = (quoi: string, message: string | undefined) =>
  `${quoi} invalide : ${message ?? "format inattendu"}`;

function lire(): ChargementCatalogue {
  const brut = fichiers[CHEMIN_CATALOGUE];
  if (brut === undefined)
    return {
      estDisponible: false,
      raison: `Catalogue introuvable (${CHEMIN_CATALOGUE}) : lancez bun run catalogue.`,
    };
  const valide = catalogueSchema.safeParse(brut);
  if (!valide.success)
    return {
      estDisponible: false,
      raison: raisonInvalide("Catalogue", valide.error.issues[0]?.message),
    };
  const officiel = lireOfficiel();
  if (officiel === null) return { estDisponible: true, catalogue: valide.data };
  if (!officiel.success)
    return {
      estDisponible: false,
      raison: raisonInvalide("Données officielles de l'école", officiel.error.issues[0]?.message),
    };
  return { estDisponible: true, catalogue: appliquerOfficielIa(valide.data, officiel.data) };
}

// Validées une fois : le fichier ne change pas pendant la vie du serveur.
let officielLu: ReturnType<typeof officielIaSchema.safeParse> | null | undefined;

function lireOfficiel() {
  if (officielLu !== undefined) return officielLu;
  const brut = fichiers[CHEMIN_OFFICIEL];
  return (officielLu = brut === undefined ? null : officielIaSchema.safeParse(brut));
}

// Préalables officiels lus sur hec.ca, proposés à la direction ; vide sans données officielles valides.
export function prealablesOfficiels(): PrealableOfficiel[] {
  const officiel = lireOfficiel();
  return officiel?.success ? officiel.data.prealables : [];
}

// Groupes officiels avec leurs places, et la date de la photo ; null sans données officielles valides.
export function groupesOfficiels(): { groupes: HorairesHec["groupes"]; extrait_le: string } | null {
  const officiel = lireOfficiel();
  return officiel?.success
    ? { groupes: officiel.data.groupes, extrait_le: officiel.data.extrait_le }
    : null;
}

export function chargerCatalogue(): ChargementCatalogue {
  cache ??= lire();
  return cache;
}
