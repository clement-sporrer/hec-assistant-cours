import type { Cheminement } from "@/domain/catalogue";
import { preferencesInitiales, type Preferences } from "@/domain/preferences";
import type { Programme, SaisonEntree } from "@/domain/profil";
import type { Requete } from "@/domain/recommandation";

// État du formulaire : la session et le cheminement restent vides tant que l'étudiant ne les a pas choisis.
export interface Brouillon {
  session_cible: string | null;
  programme: Programme;
  cheminement: Cheminement | null;
  saison_entree: SaisonEntree | null;
  est_preparation_exigee: boolean;
  cours_reussis: string[];
  // Sans relevé, l'étudiant coche ses cours lui-même ; reste local, jamais envoyé au moteur.
  est_sans_releve: boolean;
  preferences: Preferences;
}

export const brouillonInitial = (): Brouillon => ({
  session_cible: null,
  programme: "msc",
  cheminement: null,
  saison_entree: null,
  est_preparation_exigee: false,
  cours_reussis: [],
  est_sans_releve: false,
  preferences: preferencesInitiales(),
});

export const brouillonDepuis = (requete: Requete): Brouillon => ({
  session_cible: requete.session_cible,
  ...requete.profil,
  // Des cours déjà cochés restent visibles et modifiables.
  est_sans_releve: requete.profil.cours_reussis.length > 0,
  preferences: requete.preferences,
});

export function champsManquants(brouillon: Brouillon): string[] {
  const manque: string[] = [];
  if (!brouillon.session_cible) manque.push("la session visée");
  if (brouillon.programme === "msc" && !brouillon.cheminement) manque.push("votre cheminement");
  return manque;
}

export function versRequete(brouillon: Brouillon): Requete | null {
  if (champsManquants(brouillon).length > 0 || !brouillon.session_cible) return null;
  // Cheminement, parcours type et préparation 20712 n'existent qu'à la M. Sc.
  const estMsc = brouillon.programme === "msc";
  return {
    session_cible: brouillon.session_cible,
    profil: {
      programme: brouillon.programme,
      cheminement: estMsc ? brouillon.cheminement : null,
      saison_entree: estMsc ? brouillon.saison_entree : null,
      est_preparation_exigee: estMsc && brouillon.est_preparation_exigee,
      cours_reussis: brouillon.cours_reussis,
    },
    preferences: brouillon.preferences,
  };
}
