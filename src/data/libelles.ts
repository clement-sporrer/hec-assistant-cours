import {
  natureCategorie,
  SEPARATEUR_CATEGORIE,
  type Cheminement,
  type Langue,
  type Saison,
} from "@/domain/catalogue";
import type { Priorite } from "@/domain/etudiant/preferences";
import type { ConditionRegle, TypeRegle } from "@/domain/direction/regles";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export const jourLabel = (jourIso: number) => JOURS[jourIso - 1] ?? String(jourIso);

export const LIBELLE_CHEMINEMENT: Record<Cheminement, string> = {
  THESIS: "Mémoire",
  PROJECT: "Projet supervisé",
};

export const LIBELLE_LANGUE: Record<Langue, string> = { fr: "Français", en: "Anglais" };

export const LIBELLE_PRIORITE: Record<Priorite, string> = {
  obligatoires: "Avancer mes cours obligatoires",
  interets: "Explorer mes intérêts",
};

const LIBELLE_CATEGORIE: Record<string, string> = {
  obligatoire_specialisation: "Obligatoire de la spécialisation",
  obligatoire_programme: "Obligatoire du programme",
  option_specialisation: "Option de la spécialisation",
  avance: "Cours avancé (maîtrise ou doctorat)",
  au_choix: "Cours au choix",
  activite_recherche: "Activité de recherche",
  activite: "Activité (mémoire, projet ou stage)",
  preparation: "Cours de préparation",
  option_bloc_1: "Option, bloc 1",
  option_bloc_2: "Option, bloc 2",
};

export const libelleCategorie = (categorie: string) =>
  LIBELLE_CATEGORIE[categorie] ?? LIBELLE_CATEGORIE[natureCategorie(categorie)] ?? categorie;

// Un bloc officiel garde le titre publié par HEC ; un bloc du classeur, le libellé de sa catégorie.
export const libelleBloc = (bloc: { categorie: string; nom: string }) =>
  bloc.categorie.includes(SEPARATEUR_CATEGORIE) ? bloc.nom : libelleCategorie(bloc.categorie);

export const estCategorieObligatoire = (categorie: string) =>
  categorie.startsWith("obligatoire") || natureCategorie(categorie) === "preparation";

export const LIBELLE_TYPE_REGLE: Record<TypeRegle, string> = {
  prealable: "Préalable (réussi avant)",
  concomitant: "Concomitant (avant ou même session)",
};

export const LIBELLE_CONDITION_REGLE: Record<ConditionRegle, string> = {
  toujours: "Tous les étudiants",
  preparation_exigee: "Seulement si 20712 est exigé à l'admission",
};

export const CREDITS_PRESUMES_AFFICHES =
  "Crédits par cours absents de la base : 3 crédits supposés. Mémoire et projet supervisé ne sont pas comptés.";

// « Donné seulement à l'hiver » : la saison dans une phrase.
export const SAISON_DANS_LA_PHRASE: Record<Saison, string> = {
  automne: "à l'automne",
  hiver: "à l'hiver",
  ete: "à l'été",
};
