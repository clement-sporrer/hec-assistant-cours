import { descriptionsCoursSchema, type FicheCours } from "@/domain/fiche-cours";

// Les descriptions (scripts/collecte/construire_descriptions.py) ne se chargent qu'à la première fiche ouverte.
const CHEMIN = "/data/clean/descriptions-cours.json";
const fichiers = import.meta.glob<unknown>("/data/clean/descriptions-cours.json", {
  import: "default",
});

export class ErreurDescriptions extends Error {}

let descriptions: Record<string, FicheCours> | null = null;

export async function chargerDescriptions(): Promise<Record<string, FicheCours>> {
  if (descriptions) return descriptions;
  const lire = fichiers[CHEMIN];
  if (!lire) return (descriptions = {});
  const valide = descriptionsCoursSchema.safeParse(await lire());
  if (!valide.success)
    throw new ErreurDescriptions(
      `Descriptions de cours invalides : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return (descriptions = valide.data);
}

// La fiche d'un cours, ou null quand aucune description n'est publiée pour ce numéro.
export async function ficheDuCours(code: string): Promise<FicheCours | null> {
  return (await chargerDescriptions())[code] ?? null;
}
