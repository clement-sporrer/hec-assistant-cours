import { natureCategorie, type Cours, type Saison } from "@/domain/catalogue";
import type { Plage, Preferences, Priorite } from "@/domain/preferences";
import type { SeanceProposee } from "@/domain/recommandation";
import { jourLabel } from "@/data/libelles";
import { seChevauchent } from "@/server/moteur/horaires";
import { interetsSatisfaits } from "@/server/moteur/interets";
import type { Progression } from "@/server/moteur/progression";

// Le score ne départage que ce qui est déjà permis : indisponibilités, langues et règles du programme
// sont des filtres stricts appliqués avant. Seuls les créneaux « à éviter » restent une préférence.

// Les obligatoires passent avant les options : un scénario doit d'abord faire avancer le cheminement.
// La préparation exigée à l'admission passe avant tout : c'est une condition de l'admission.
export const POIDS_CATEGORIE: Record<string, number> = {
  preparation: 110,
  obligatoire_specialisation: 100,
  obligatoire_programme: 80,
  option_specialisation: 40,
  avance: 30,
  au_choix: 20,
  option_bloc_1: 40,
  option_bloc_2: 40,
};
// En priorité « intérêts », un cours à option d'un domaine choisi dépasse un obligatoire (40 + 100 > 100).
export const BONUS_DOMAINE: Record<Priorite, number> = { obligatoires: 25, interets: 100 };
// Offert une seule saison par an : le reporter, c'est attendre un an. Une option rare vaut alors un obligatoire du programme.
export const BONUS_SEULE_SAISON = 40;
// Un créneau « à éviter » coûte moins qu'un obligatoire ne rapporte : on l'évite si une autre option existe.
export const PENALITE_CRENEAU_A_EVITER = 30;

const SAISON_DANS_LA_PHRASE: Record<Saison, string> = {
  automne: "à l'automne",
  hiver: "à l'hiver",
  ete: "à l'été",
};

export interface Evaluation {
  score: number;
  raisons: string[];
  remarques: string[];
}

export const decrirePlage = (p: Plage) =>
  `${jourLabel(p.jour_iso).toLowerCase()} de ${p.debut} à ${p.fin}`;

export const touchePlage = (seances: SeanceProposee[], plage: Plage) =>
  seances.some((s) =>
    seChevauchent(s, { jour_iso: plage.jour_iso, debut: plage.debut, fin: plage.fin }),
  );

export function evaluerOption(
  cours: Cours,
  seances: SeanceProposee[],
  preferences: Preferences,
  progression: Progression,
  saisonCible: Saison,
  estImpose: boolean,
): Evaluation {
  const evaluation: Evaluation = {
    score:
      POIDS_CATEGORIE[cours.categorie] ?? POIDS_CATEGORIE[natureCategorie(cours.categorie)] ?? 0,
    // La catégorie s'affiche à part (badge) : les raisons ne disent que ce qui distingue ce cours.
    raisons: [],
    remarques: [],
  };
  for (const plage of preferences.plages_interdites.filter((p) => p.niveau === "a_eviter")) {
    if (!touchePlage(seances, plage)) continue;
    evaluation.score -= PENALITE_CRENEAU_A_EVITER;
    evaluation.remarques.push(`Sur un créneau à éviter (${decrirePlage(plage)})`);
  }
  if (progression.estOffertSeulementCetteSaison(cours.id)) {
    evaluation.score += BONUS_SEULE_SAISON;
    evaluation.raisons.push(
      `Offert seulement ${SAISON_DANS_LA_PHRASE[saisonCible]} : sinon, attendre un an`,
    );
  }
  // Un seul bonus même si le cours touche plusieurs intérêts : le domaine et ses thèmes ne se cumulent pas.
  const interets = interetsSatisfaits(cours, preferences.interets);
  if (interets.length > 0) {
    evaluation.score += BONUS_DOMAINE[preferences.priorite];
    evaluation.raisons.push(`Correspond à votre intérêt : ${interets.join(", ")}`);
  }
  if (estImpose) evaluation.raisons.push("Vous avez demandé ce cours");
  return evaluation;
}
