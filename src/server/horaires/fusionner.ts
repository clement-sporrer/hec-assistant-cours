import type { Catalogue } from "@/domain/catalogue";
import type { SessionImportee } from "@/domain/horaires";
import { libelleSession, SAISON_PAR_LETTRE } from "@/data/sessions";

// Catalogue vu avec les horaires importés par la direction : une session importée remplace
// entièrement les groupes que le catalogue avait pour elle. Un cours inconnu du catalogue est ignoré.
export function fusionnerHoraires(catalogue: Catalogue, importees: SessionImportee[]): Catalogue {
  if (importees.length === 0) return catalogue;
  const idsCours = new Set(catalogue.cours.map((c) => c.id));
  const sessionsImportees = new Set(importees.map((s) => s.session_id));
  const nouvelles = importees
    .filter((s) => !catalogue.sessions.some((existante) => existante.id === s.session_id))
    .map((s) => ({
      id: s.session_id,
      annee: Number(s.session_id.slice(1)),
      saison: SAISON_PAR_LETTRE[s.session_id.charAt(0)]!,
      libelle: libelleSession(s.session_id),
    }));
  return {
    ...catalogue,
    sessions: [...catalogue.sessions, ...nouvelles],
    groupes: [
      ...catalogue.groupes.filter((g) => !sessionsImportees.has(g.session_id)),
      ...importees.flatMap((s) => s.groupes.filter((g) => idsCours.has(g.cours_id))),
    ],
  };
}
