import type { Catalogue } from "@/domain/catalogue";
import type { OfficielIa } from "@/domain/horaires";
import { appliquerHorairesHec } from "@/server/catalogue/horaires-hec-enligne";

// Complète le classeur avec les sources officielles de HEC : titres publiés, cours listés par le programme mais absents
// de la BD, paires français/anglais, puis horaires et crédits officiels. Les préalables restent à la direction.
export function appliquerOfficielIa(catalogue: Catalogue, officiel: OfficielIa): Catalogue {
  const ids = new Set(catalogue.cours.map((c) => c.id));
  const cours = [
    ...catalogue.cours.map((c) => ({ ...c, titre: officiel.titres[c.code] ?? c.titre })),
    ...officiel.cours_ajoutes.filter((c) => !ids.has(c.id)),
  ];
  const tousIds = new Set(cours.map((c) => c.id));
  const paire = ([a, b]: [string, string]) => [a, b].sort().join("|");
  const connues = new Set(catalogue.equivalences.map(paire));
  const equivalences = [
    ...catalogue.equivalences,
    ...officiel.equivalences.filter(
      (e) => tousIds.has(e[0]) && tousIds.has(e[1]) && !connues.has(paire(e)),
    ),
  ];
  return appliquerHorairesHec({ ...catalogue, cours, equivalences }, officiel);
}
