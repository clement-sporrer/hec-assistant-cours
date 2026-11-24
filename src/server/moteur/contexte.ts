import type { Catalogue } from "@/domain/catalogue";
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
  admissibilite: Admissibilite;
  progression: Progression;
  regles: ApplicationRegles;
  // Sujet libre de l'étudiant comparé aux descriptions publiques ; null quand il n'en a pas donné ou qu'on ne les a pas lues.
  pertinences: PertinenceInterets | null;
}
