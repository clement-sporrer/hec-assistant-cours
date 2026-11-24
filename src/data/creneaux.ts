import type { NiveauPlage, Plage } from "@/domain/etudiant/preferences";

// Les 4 créneaux de cours HEC, élargis pour couvrir les variantes d'été (08:00, 18:00) sans se chevaucher.
export const CRENEAUX = [
  { id: "matin", libelle: "Matin", horaire: "8 h 30 à 11 h 30", debut: "08:00", fin: "11:45" },
  { id: "midi", libelle: "Midi", horaire: "12 h à 15 h", debut: "11:45", fin: "15:15" },
  {
    id: "apres_midi",
    libelle: "Après-midi",
    horaire: "15 h 30 à 18 h 30",
    debut: "15:15",
    fin: "18:40",
  },
  { id: "soir", libelle: "Soir", horaire: "18 h 45 à 21 h 45", debut: "18:40", fin: "22:00" },
] as const;

type Creneau = (typeof CRENEAUX)[number];

// Lundi à vendredi : aucun cours du programme n'a lieu la fin de semaine.
export const JOURS_OUVRES = [
  { iso: 1, court: "Lun", long: "Lundi" },
  { iso: 2, court: "Mar", long: "Mardi" },
  { iso: 3, court: "Mer", long: "Mercredi" },
  { iso: 4, court: "Jeu", long: "Jeudi" },
  { iso: 5, court: "Ven", long: "Vendredi" },
] as const;

// Une case de la grille est libre, à éviter ou indisponible ; un clic passe à l'état suivant.
export type EtatCase = "libre" | NiveauPlage;
export const ETAT_SUIVANT: Record<EtatCase, EtatCase> = {
  libre: "a_eviter",
  a_eviter: "indisponible",
  indisponible: "libre",
};

const estCase = (p: Plage, jourIso: number, creneau: Creneau) =>
  p.jour_iso === jourIso && p.debut === creneau.debut && p.fin === creneau.fin;

export function etatCase(plages: Plage[], jourIso: number, creneau: Creneau): EtatCase {
  return plages.find((p) => estCase(p, jourIso, creneau))?.niveau ?? "libre";
}

export function definirCase(
  plages: Plage[],
  jourIso: number,
  creneau: Creneau,
  etat: EtatCase,
): Plage[] {
  const autres = plages.filter((p) => !estCase(p, jourIso, creneau));
  if (etat === "libre") return autres;
  return [...autres, { jour_iso: jourIso, debut: creneau.debut, fin: creneau.fin, niveau: etat }];
}
