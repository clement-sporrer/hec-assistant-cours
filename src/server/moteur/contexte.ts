import type { Catalogue } from "@/domain/catalogue";
import type { SessionResolue } from "@/domain/recommandation";
import type { Admissibilite } from "@/server/moteur/admissibilite";
import type { Progression } from "@/server/moteur/progression";
import type { ApplicationRegles } from "@/server/moteur/regles";

// Ce qui ne dépend que du profil, de la session et des règles : calculé une fois,
// réutilisé pour chaque jeu de préférences essayé.
export interface ContexteMoteur {
  catalogue: Catalogue;
  session: SessionResolue;
  admissibilite: Admissibilite;
  progression: Progression;
  regles: ApplicationRegles;
}
