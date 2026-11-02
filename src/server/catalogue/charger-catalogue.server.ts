import { catalogueSchema, type Catalogue } from "@/domain/catalogue";
import { horairesHecSchema } from "@/domain/horaires";
import { appliquerHorairesHec } from "@/server/catalogue/horaires-hec-enligne";

// Le catalogue est généré localement (scripts/importer_catalogue.py), les horaires officiels par
// scripts/structurer_hec_enligne.py. import.meta.glob renvoie {} si un fichier est absent : le build passe,
// l'app répond « non configuré » sans catalogue, et garde les horaires du classeur sans extraction.
const fichiers = import.meta.glob<unknown>(
  ["/data/clean/catalogue.json", "/data/clean/horaires-hec-enligne.json"],
  { eager: true, import: "default" },
);
const CHEMIN_CATALOGUE = "/data/clean/catalogue.json";
const CHEMIN_HORAIRES_HEC = "/data/clean/horaires-hec-enligne.json";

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
  const brutHec = fichiers[CHEMIN_HORAIRES_HEC];
  if (brutHec === undefined) return { estDisponible: true, catalogue: valide.data };
  const hec = horairesHecSchema.safeParse(brutHec);
  if (!hec.success)
    return {
      estDisponible: false,
      raison: raisonInvalide("Horaires HEC en ligne", hec.error.issues[0]?.message),
    };
  return { estDisponible: true, catalogue: appliquerHorairesHec(valide.data, hec.data) };
}

export function chargerCatalogue(): ChargementCatalogue {
  cache ??= lire();
  return cache;
}
