import type { CoursEchangeable } from "@/domain/etudiant/recommandation";
import type { Combinaison, Option } from "@/server/moteur/composition/recherche";

// Les autres cours possibles : ceux qui entrent dans au moins un horaire valide (sans conflit, règles et limites
// de l'étudiant respectées) mais dans aucun des horaires proposés. L'étudiant en prend un d'un geste, au lieu
// d'écarter un par un ceux qu'il ne veut pas.
// Au-delà, la liste ne se lit plus : les mieux classés d'abord.
export const AUTRES_COURS_MAX = 12;

const versEchangeable = (o: Option): CoursEchangeable => ({
  id: o.cours.id,
  code: o.cours.code,
  titre: o.cours.titre,
  categorie: o.cours.categorie,
  langue: o.cours.langue,
  seances: o.seances,
  alerte_report: o.evaluation.alerte_report,
});

export function listerAutresCours(
  combinaisons: Combinaison[],
  retenues: Combinaison[],
): CoursEchangeable[] {
  const dejaProposes = new Set(retenues.flatMap((c) => c.options.map((o) => o.cle)));
  // Pour chaque cours, le meilleur horaire où il figure : son rang dans la liste et les séances à montrer.
  const meilleurs = new Map<string, { option: Option; score: number }>();
  for (const combinaison of combinaisons) {
    for (const option of combinaison.options) {
      if (dejaProposes.has(option.cle)) continue;
      const connu = meilleurs.get(option.cle);
      if (!connu || combinaison.score > connu.score)
        meilleurs.set(option.cle, { option, score: combinaison.score });
    }
  }
  return [...meilleurs.values()]
    .sort((a, b) => b.score - a.score || a.option.cours.code.localeCompare(b.option.cours.code))
    .slice(0, AUTRES_COURS_MAX)
    .map((m) => versEchangeable(m.option));
}
