import type { Cours } from "@/domain/catalogue";
import {
  creditsDuCours,
  estHorsTotal,
  estObligatoire,
  type CreditsProgramme,
} from "@/server/moteur/admissibilite";
import type { SeanceProposee } from "@/domain/etudiant/recommandation";
import type { Evaluation } from "@/server/moteur/composition/evaluation";
import { groupesSeChevauchent } from "@/server/moteur/horaires";

export interface Option {
  cours: Cours;
  cle: string;
  groupe: string | null;
  groupe_id: string;
  // Numéro de groupe repris d'un ancien horaire : à confirmer dans HEC en ligne.
  est_groupe_provisoire: boolean;
  seances: SeanceProposee[];
  evaluation: Evaluation;
}

export interface Combinaison {
  options: Option[];
  score: number;
}

// Garde-fou : au-delà, la recherche s'arrête ; les options sont triées par score, les premières trouvées sont les meilleures candidates.
const LIMITE_COMBINAISONS = 200_000;
// Garde-fou de coût : au-delà de ce nombre de branches explorées, la recherche s'arrête avec ce qu'elle a trouvé.
// Le vrai catalogue reste loin en dessous ; seule une demande construite pour être coûteuse l'atteint.
const LIMITE_BRANCHES = 300_000;

// Ce qu'un scénario ne peut pas dépasser : la place restante de chaque bloc, et les crédits restants du programme.
interface Limites {
  plafonds: Map<string, number>;
  creditsProgramme: CreditsProgramme | null;
}

function depasseLeProgramme(option: Option, choisies: Option[], limites: Limites): boolean {
  const credits = limites.creditsProgramme;
  if (credits === null) return false;
  const comptes = [...choisies, option].filter((o) => !estHorsTotal(o.cours));
  const somme = (liste: Option[]) => liste.reduce((s, o) => s + creditsDuCours(o.cours), 0);
  // Les options n'ont droit qu'aux crédits que les obligatoires restants leur laissent.
  const options = comptes.filter((o) => !estObligatoire(o.cours.categorie));
  return (
    somme(comptes) > credits.restants ||
    somme(options) > credits.restants - credits.manque_obligatoires
  );
}

function estCompatible(option: Option, choisies: Option[], limites: Limites): boolean {
  if (choisies.some((c) => c.cle === option.cle)) return false;
  if (choisies.some((c) => groupesSeChevauchent(c.seances, option.seances))) return false;
  if (depasseLeProgramme(option, choisies, limites)) return false;
  const plafonds = limites.plafonds;
  const plafond = plafonds.get(option.cours.categorie);
  if (plafond === undefined) return true;
  return choisies.filter((c) => c.cours.categorie === option.cours.categorie).length < plafond;
}

// Une combinaison donnée de l'extérieur (un horaire ajusté à la main) passe les mêmes contrôles que la recherche :
// pas de doublon, pas de chevauchement, plafonds des blocs et crédits du programme, contraintes sur l'horaire entier.
export function estCombinaisonPermise(
  options: Option[],
  limites: Limites,
  estAcceptable: (choisies: Option[]) => boolean = () => true,
): boolean {
  const choisies: Option[] = [];
  for (const option of options) {
    if (!estCompatible(option, choisies, limites)) return false;
    choisies.push(option);
  }
  return estAcceptable(choisies);
}

// Énumère toutes les combinaisons de `taille` options sans conflit d'horaire, sans doublon d'équivalence, dans les plafonds de blocs,
// qui contiennent toutes les `clesRequises`, puis ne garde que celles qui passent `estAcceptable` (contraintes sur le scénario entier).
export function enumererCombinaisons(
  options: Option[],
  taille: number,
  limites: Limites,
  estAcceptable: (choisies: Option[]) => boolean = () => true,
  clesRequises: ReadonlySet<string> = new Set(),
): Combinaison[] {
  const triees = [...options].sort((a, b) => b.evaluation.score - a.evaluation.score);
  const resultats: Combinaison[] = [];
  const choisies: Option[] = [];

  // Élague tôt : sans place pour les cours requis manquants, inutile de continuer cette branche.
  const manqueRequis = () =>
    [...clesRequises].filter((cle) => !choisies.some((o) => o.cle === cle)).length;

  let branches = 0;
  const explorer = (depart: number) => {
    branches++;
    if (resultats.length >= LIMITE_COMBINAISONS || branches > LIMITE_BRANCHES) return;
    if (manqueRequis() > taille - choisies.length) return;
    if (choisies.length === taille) {
      if (!estAcceptable(choisies)) return;
      resultats.push({
        options: [...choisies],
        score: choisies.reduce((s, o) => s + o.evaluation.score, 0),
      });
      return;
    }
    for (let i = depart; i <= triees.length - (taille - choisies.length); i++) {
      const option = triees[i]!;
      if (!estCompatible(option, choisies, limites)) continue;
      choisies.push(option);
      explorer(i + 1);
      choisies.pop();
    }
  };

  explorer(0);
  return resultats;
}

const signature = (c: Combinaison) =>
  c.options
    .map((o) => o.cle)
    .sort()
    .join("|");

// Meilleures combinaisons dont l'ensemble de cours diffère : deux groupes du même ensemble ne font pas deux scénarios.
export function choisirScenariosDistincts(
  combinaisons: Combinaison[],
  nombre: number,
): Combinaison[] {
  // Quelques passes sur la liste plutôt qu'un tri complet : on n'en garde que `nombre` sur des milliers.
  // À score égal, la première rencontrée l'emporte, comme le ferait un tri stable.
  const vues = new Set<string>();
  const retenues: Combinaison[] = [];
  while (retenues.length < nombre) {
    let meilleure: Combinaison | null = null;
    for (const c of combinaisons) {
      if (meilleure !== null && c.score <= meilleure.score) continue;
      if (vues.has(signature(c))) continue;
      meilleure = c;
    }
    if (meilleure === null) break;
    vues.add(signature(meilleure));
    retenues.push(meilleure);
  }
  return retenues;
}
