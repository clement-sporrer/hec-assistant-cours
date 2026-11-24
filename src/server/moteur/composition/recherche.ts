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

// Crédits qu'une option ajoute au total du programme, et à la part laissée aux options.
const creditsComptes = (option: Option) =>
  estHorsTotal(option.cours) ? 0 : creditsDuCours(option.cours);
const creditsDOption = (option: Option) =>
  estObligatoire(option.cours.categorie) ? 0 : creditsComptes(option);

// Options choisies et leurs totaux, tenus à chaque ajout et retrait : rien n'est recompté à chaque branche.
class Selection {
  readonly options: Option[] = [];
  private readonly cles = new Set<string>();
  private readonly parCategorie = new Map<string, number>();
  private credits = 0;
  private creditsOptions = 0;

  constructor(private readonly limites: Limites) {}

  // Pas de doublon, pas de chevauchement, crédits du programme et plafond du bloc.
  accepte(option: Option): boolean {
    if (this.cles.has(option.cle)) return false;
    if (this.options.some((c) => groupesSeChevauchent(c.seances, option.seances))) return false;
    if (this.depasseLeProgramme(option)) return false;
    const plafond = this.limites.plafonds.get(option.cours.categorie);
    return plafond === undefined || (this.parCategorie.get(option.cours.categorie) ?? 0) < plafond;
  }

  ajouter(option: Option) {
    this.options.push(option);
    this.cles.add(option.cle);
    this.compter(option, 1);
  }

  retirer() {
    const option = this.options.pop()!;
    this.cles.delete(option.cle);
    this.compter(option, -1);
  }

  contient(cle: string) {
    return this.cles.has(cle);
  }

  private compter(option: Option, sens: 1 | -1) {
    const categorie = option.cours.categorie;
    this.parCategorie.set(categorie, (this.parCategorie.get(categorie) ?? 0) + sens);
    this.credits += sens * creditsComptes(option);
    this.creditsOptions += sens * creditsDOption(option);
  }

  // Les options n'ont droit qu'aux crédits que les obligatoires restants leur laissent.
  private depasseLeProgramme(option: Option): boolean {
    const credits = this.limites.creditsProgramme;
    if (credits === null) return false;
    return (
      this.credits + creditsComptes(option) > credits.restants ||
      this.creditsOptions + creditsDOption(option) > credits.restants - credits.manque_obligatoires
    );
  }
}

// Une combinaison donnée de l'extérieur (un horaire ajusté à la main) passe les mêmes contrôles que la recherche :
// pas de doublon, pas de chevauchement, plafonds des blocs et crédits du programme, contraintes sur l'horaire entier.
export function estCombinaisonPermise(
  options: Option[],
  limites: Limites,
  estAcceptable: (choisies: Option[]) => boolean = () => true,
): boolean {
  const selection = new Selection(limites);
  for (const option of options) {
    if (!selection.accepte(option)) return false;
    selection.ajouter(option);
  }
  return estAcceptable(selection.options);
}

// Énumère toutes les combinaisons de `taille` options sans conflit d'horaire, sans doublon d'équivalence, dans les plafonds de blocs,
// qui contiennent toutes les `clesRequises`, puis ne garde que celles qui passent `estAcceptable` (contraintes sur le scénario entier).
// `limite` arrête la recherche plus tôt : 1 suffit pour savoir s'il existe une combinaison.
export function enumererCombinaisons(
  options: Option[],
  taille: number,
  limites: Limites,
  estAcceptable: (choisies: Option[]) => boolean = () => true,
  clesRequises: ReadonlySet<string> = new Set(),
  limite = LIMITE_COMBINAISONS,
): Combinaison[] {
  const triees = [...options].sort((a, b) => b.evaluation.score - a.evaluation.score);
  const resultats: Combinaison[] = [];
  const selection = new Selection(limites);
  const choisies = selection.options;

  // Élague tôt : sans place pour les cours requis manquants, inutile de continuer cette branche.
  const manqueRequis = () => {
    let manque = 0;
    for (const cle of clesRequises) if (!selection.contient(cle)) manque++;
    return manque;
  };

  let branches = 0;
  const explorer = (depart: number) => {
    branches++;
    if (resultats.length >= limite || branches > LIMITE_BRANCHES) return;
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
      if (!selection.accepte(option)) continue;
      selection.ajouter(option);
      explorer(i + 1);
      selection.retirer();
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
