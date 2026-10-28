import type { Cheminement } from "@/domain/catalogue";
import { preferencesInitiales, type Preferences } from "@/domain/preferences";
import type { SaisonEntree } from "@/domain/profil";
import type { Requete } from "@/domain/recommandation";

// État du formulaire : la session et le cheminement restent vides tant que l'étudiant ne les a pas choisis.
export interface Brouillon {
  session_cible: string | null;
  cheminement: Cheminement | null;
  saison_entree: SaisonEntree | null;
  est_preparation_exigee: boolean;
  cours_reussis: string[];
  preferences: Preferences;
}

export const brouillonInitial = (): Brouillon => ({
  session_cible: null,
  cheminement: null,
  saison_entree: null,
  est_preparation_exigee: false,
  cours_reussis: [],
  preferences: preferencesInitiales(),
});

export const brouillonDepuis = (requete: Requete): Brouillon => ({
  session_cible: requete.session_cible,
  ...requete.profil,
  preferences: requete.preferences,
});

export function champsManquants(brouillon: Brouillon): string[] {
  const manque: string[] = [];
  if (!brouillon.session_cible) manque.push("la session visée");
  if (!brouillon.cheminement) manque.push("votre cheminement");
  return manque;
}

export function versRequete(brouillon: Brouillon): Requete | null {
  if (!brouillon.session_cible || !brouillon.cheminement) return null;
  return {
    session_cible: brouillon.session_cible,
    profil: {
      cheminement: brouillon.cheminement,
      saison_entree: brouillon.saison_entree,
      est_preparation_exigee: brouillon.est_preparation_exigee,
      cours_reussis: brouillon.cours_reussis,
    },
    preferences: brouillon.preferences,
  };
}
