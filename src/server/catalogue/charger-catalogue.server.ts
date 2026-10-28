import { catalogueSchema, type Catalogue } from "@/domain/catalogue";

// Le catalogue est généré localement (scripts/importer_catalogue.py) et ignoré par git.
// import.meta.glob renvoie {} si le fichier est absent : le build passe, l'app répond « non configuré ».
const fichiers = import.meta.glob<unknown>("/data/clean/catalogue.json", {
  eager: true,
  import: "default",
});
const CHEMIN_CATALOGUE = "/data/clean/catalogue.json";

export type ChargementCatalogue =
  { estDisponible: true; catalogue: Catalogue } | { estDisponible: false; raison: string };

let cache: ChargementCatalogue | null = null;

export function chargerCatalogue(): ChargementCatalogue {
  if (cache) return cache;
  const brut = fichiers[CHEMIN_CATALOGUE];
  if (brut === undefined) {
    cache = {
      estDisponible: false,
      raison: `Catalogue introuvable (${CHEMIN_CATALOGUE}) : lancez bun run catalogue.`,
    };
    return cache;
  }
  const valide = catalogueSchema.safeParse(brut);
  cache = valide.success
    ? { estDisponible: true, catalogue: valide.data }
    : {
        estDisponible: false,
        raison: `Catalogue invalide : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
      };
  return cache;
}
