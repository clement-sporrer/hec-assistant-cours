import type { Catalogue, Groupe } from "@/domain/catalogue";
import { sessionDuCatalogue } from "@/data/sessions";

export interface SessionHoraires {
  session_id: string;
  groupes: Groupe[];
}

// Une session fournie remplace entièrement les groupes que le catalogue avait pour elle.
// Un cours inconnu du catalogue est ignoré.
export function fusionnerHoraires(catalogue: Catalogue, importees: SessionHoraires[]): Catalogue {
  if (importees.length === 0) return catalogue;
  const idsCours = new Set(catalogue.cours.map((c) => c.id));
  const sessionsImportees = new Set(importees.map((s) => s.session_id));
  const nouvelles = importees
    .filter((s) => !catalogue.sessions.some((existante) => existante.id === s.session_id))
    .flatMap((s) => sessionDuCatalogue(s.session_id) ?? []);
  return {
    ...catalogue,
    sessions: [...catalogue.sessions, ...nouvelles],
    groupes: [
      ...catalogue.groupes.filter((g) => !sessionsImportees.has(g.session_id)),
      ...importees.flatMap((s) => s.groupes.filter((g) => idsCours.has(g.cours_id))),
    ],
  };
}
