import type { Catalogue, Groupe } from "@/domain/catalogue";
import type { SessionResolue } from "@/domain/etudiant/recommandation";
import type { Admissibilite } from "@/server/moteur/admissibilite";
import type { Progression } from "@/server/moteur/bilan/progression";
import type { PertinenceInterets } from "@/server/moteur/pertinence/types";
import type { ApplicationRegles } from "@/server/moteur/regles";

// Ce qui ne dépend que du profil, de la session et des règles : calculé une fois,
// réutilisé pour chaque jeu de préférences essayé.
export interface ContexteMoteur {
  catalogue: Catalogue;
  session: SessionResolue;
  // Groupes de la session source, par cours : lus à chaque option et à chaque scénario.
  groupesParCours: Map<string, Groupe[]>;
  admissibilite: Admissibilite;
  progression: Progression;
  regles: ApplicationRegles;
  // Sujet libre de l'étudiant comparé aux descriptions publiques ; null quand il n'en a pas donné ou qu'on ne les a pas lues.
  pertinences: PertinenceInterets | null;
}

export function indexerGroupes(catalogue: Catalogue, sessionId: string): Map<string, Groupe[]> {
  const index = new Map<string, Groupe[]>();
  for (const groupe of catalogue.groupes) {
    if (groupe.session_id !== sessionId) continue;
    const liste = index.get(groupe.cours_id);
    if (liste) liste.push(groupe);
    else index.set(groupe.cours_id, [groupe]);
  }
  return index;
}
