import type { Cours } from "@/domain/catalogue";
import type { SeanceProposee } from "@/domain/recommandation";
import type { Evaluation } from "@/server/moteur/evaluation";
import { groupesSeChevauchent } from "@/server/moteur/horaires";

export interface Option {
  cours: Cours;
  cle: string;
  groupe: string | null;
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
export const LIMITE_COMBINAISONS = 200_000;
// Garde-fou de coût : au-delà de ce nombre de branches explorées, la recherche s'arrête avec ce qu'elle a trouvé.
// Le vrai catalogue reste loin en dessous ; seule une demande construite pour être coûteuse l'atteint.
export const LIMITE_BRANCHES = 300_000;

function estCompatible(option: Option, choisies: Option[], plafonds: Map<string, number>): boolean {
  if (choisies.some((c) => c.cle === option.cle)) return false;
  if (choisies.some((c) => groupesSeChevauchent(c.seances, option.seances))) return false;
  const plafond = plafonds.get(option.cours.categorie);
  if (plafond === undefined) return true;
  return choisies.filter((c) => c.cours.categorie === option.cours.categorie).length < plafond;
}

// Énumère toutes les combinaisons de `taille` options sans conflit d'horaire, sans doublon d'équivalence, dans les plafonds de blocs,
// qui contiennent toutes les `clesRequises`, puis ne garde que celles qui passent `estAcceptable` (contraintes sur le scénario entier).
export function enumererCombinaisons(
  options: Option[],
  taille: number,
  plafonds: Map<string, number>,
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
      if (!estCompatible(option, choisies, plafonds)) continue;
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
  const vues = new Set<string>();
  const retenues: Combinaison[] = [];
  for (const c of [...combinaisons].sort((a, b) => b.score - a.score)) {
    const sig = signature(c);
    if (vues.has(sig)) continue;
    vues.add(sig);
    retenues.push(c);
    if (retenues.length === nombre) break;
  }
  return retenues;
}
