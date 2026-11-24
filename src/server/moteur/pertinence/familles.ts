import { FAMILLES_INTERETS, type FamilleInteret } from "@/data/interets/familles-interets";
import { codeDeBase } from "@/data/codes-cours";
import { termesCommuns } from "@/server/moteur/pertinence/explication";
import { proximites, type OptionsClassement } from "@/server/moteur/pertinence/classer";
import type { IndexCours } from "@/server/moteur/pertinence/lexique/index-cours";
import { SEUIL_FAMILLE } from "@/server/moteur/pertinence/lecture";
import type { PertinenceCours } from "@/server/moteur/pertinence/types";

// Une famille ne se propose à un étudiant que si son programme compte assez de cours qui en font partie :
// jamais une tuile qui ne mène à rien.
export const COURS_PAR_FAMILLE_MIN = 2;

export interface FamilleDisponible {
  id: string;
  libelle: string;
  // Cours du programme qui font partie de la famille.
  nombre_cours: number;
}

// Un mot générique (« services », « public ») ne suffit pas à faire d'un cours un membre : il en faut deux, distincts.
const MOTS_COMMUNS_MIN = 2;

// Cours qui font partie d'une famille : ceux dont la proximité à l'ensemble de ses mots-clés dépasse SEUIL_FAMILLE
// et dont le titre ou la description contient au moins MOTS_COMMUNS_MIN de ces mots.
export function coursDeLaFamille(
  index: IndexCours,
  famille: FamilleInteret,
  options: OptionsClassement = {},
): Map<string, PertinenceCours> {
  const requete = famille.facettes.join(" ");
  const candidats = proximites(
    index,
    requete,
    { type: "famille", libelle: famille.libelle },
    options,
    SEUIL_FAMILLE,
  );
  return new Map(
    [...candidats].filter(([code]) => {
      const fiche = index.fiches.get(code);
      return (
        fiche !== undefined &&
        termesCommuns(requete, `${fiche.titre ?? ""} ${fiche.description}`).length >=
          MOTS_COMMUNS_MIN
      );
    }),
  );
}

// Les familles d'un programme, avec leur nombre de cours ; seules celles qui en ont assez sont rendues.
// La version anglaise d'un cours (suffixe A) sans fiche propre compte par la fiche française.
// Appartenances sans explications, calculées une fois par index : les familles d'un programme n'ont besoin que de comptes.
const APPARTENANCES = new WeakMap<IndexCours, Map<string, Map<string, PertinenceCours>>>();

function appartenances(index: IndexCours, famille: FamilleInteret): Map<string, PertinenceCours> {
  const parFamille = APPARTENANCES.get(index) ?? new Map<string, Map<string, PertinenceCours>>();
  APPARTENANCES.set(index, parFamille);
  const connues = parFamille.get(famille.id);
  if (connues) return connues;
  const calculees = coursDeLaFamille(index, famille, { avecExplications: false });
  parFamille.set(famille.id, calculees);
  return calculees;
}

export function famillesDisponibles(
  index: IndexCours,
  codesDuProgramme: Iterable<string>,
  familles: readonly FamilleInteret[] = FAMILLES_INTERETS,
): FamilleDisponible[] {
  const codes = [...codesDuProgramme].map((c) => (index.fiches.has(c) ? c : codeDeBase(c)));
  return familles
    .map((f) => {
      const membres = appartenances(index, f);
      return {
        id: f.id,
        libelle: f.libelle,
        nombre_cours: new Set(codes.filter((c) => membres.has(c))).size,
      };
    })
    .filter((f) => f.nombre_cours >= COURS_PAR_FAMILLE_MIN);
}
