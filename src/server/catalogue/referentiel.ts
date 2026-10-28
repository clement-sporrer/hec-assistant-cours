import type { Catalogue } from "@/domain/catalogue";
import type { Referentiel } from "@/domain/recommandation";

// Ce que l'interface a besoin de connaître du catalogue : les domaines d'intérêt et les cours à cocher comme réussis.
export function construireReferentiel(catalogue: Catalogue): Referentiel {
  const cours = catalogue.cours
    .filter((c) => c.type === "cours")
    .map((c) => ({
      id: c.id,
      code: c.code,
      titre: c.titre,
      categorie: c.categorie,
      cheminement: c.cheminement,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const domaines = [
    ...new Set(catalogue.cours.map((c) => c.domaine).filter((d): d is string => d !== null)),
  ].sort();
  return { version_programme: catalogue.version_programme.annee_reference, domaines, cours };
}
